// Tests for the waitlist handler against a fake Redis. Run:  npx tsx scripts/waitlist-test.ts

import assert from "node:assert/strict";
import { handleWaitlist, waitlistRun, RATE_MAX, type Run } from "../lib/waitlist";
import { sendWaitlistConfirmation } from "../lib/waitlistMail";

/** Just the commands the handler uses. */
function fakeRedis() {
  const hash = new Map<string, string>();
  const counters = new Map<string, number>();
  const run: Run = async (...cmd) => {
    const [op, ...a] = cmd.map(String);
    if (op === "INCR") return counters.set(a[0], (counters.get(a[0]) ?? 0) + 1) && counters.get(a[0]);
    if (op === "EXPIRE") return 1;
    if (op === "HSETNX") return hash.has(a[1]) ? 0 : (hash.set(a[1], a[2]), 1);
    throw new Error("unsupported " + op);
  };
  return { run, hash };
}

let passed = 0;
const t = async (name: string, fn: () => Promise<void>) => {
  try {
    await fn();
    passed++;
    console.log("PASS  " + name);
  } catch (e) {
    console.log("FAIL  " + name + "\n      " + (e instanceof Error ? e.message : e));
    process.exitCode = 1;
  }
};
const NOW = new Date("2026-12-03T10:00:00Z");

(async () => {
  await t("valid email is trimmed, lowercased and stored with time and source", async () => {
    const r = fakeRedis();
    const out = await handleWaitlist({ body: { email: "  Kev@Example.COM ", source: "/waitlist" }, ip: "1.1.1.1" }, r.run, NOW);
    assert.deepEqual(out, { status: 200, body: { ok: true, status: "added" } });
    assert.deepEqual(JSON.parse(r.hash.get("kev@example.com")!), { at: NOW.toISOString(), source: "/waitlist" });
  });

  await t("invalid emails are rejected with 400 and not stored", async () => {
    const r = fakeRedis();
    const tooLong = "a".repeat(250) + "@b.co";
    for (const email of ["", "nope", "a@b", "a b@c.de", "a@@c.de", tooLong, 42, null]) {
      const out = await handleWaitlist({ body: { email }, ip: "2.2.2.2" }, r.run, NOW);
      assert.equal(out.status, 400, String(email));
    }
    assert.equal(r.hash.size, 0);
  });

  await t("a duplicate (any casing) says exists and keeps the first record", async () => {
    const r = fakeRedis();
    await handleWaitlist({ body: { email: "a@b.co" }, ip: "3.3.3.3" }, r.run, NOW);
    const out = await handleWaitlist({ body: { email: "A@B.co" }, ip: "3.3.3.3" }, r.run, new Date("2027-01-01"));
    assert.deepEqual(out.body, { ok: true, status: "exists" });
    assert.equal(r.hash.size, 1);
    assert.equal(JSON.parse(r.hash.get("a@b.co")!).at, NOW.toISOString());
  });

  await t("honeypot filled: looks like success, stores nothing", async () => {
    const r = fakeRedis();
    const out = await handleWaitlist({ body: { email: "bot@spam.io", website: "http://x" }, ip: "4.4.4.4" }, r.run, NOW);
    assert.equal(out.status, 200);
    assert.equal(r.hash.size, 0);
  });

  await t("store missing: 503 and never ok", async () => {
    const out = await handleWaitlist({ body: { email: "a@b.co" }, ip: "5.5.5.5" }, null, NOW);
    assert.equal(out.status, 503);
    assert.equal(out.body.ok, false);
    assert.equal(waitlistRun({} as NodeJS.ProcessEnv), null);
  });

  await t("store error: 502, never ok", async () => {
    const out = await handleWaitlist({ body: { email: "a@b.co" }, ip: "6.6.6.6" }, async () => { throw new Error("down"); }, NOW);
    assert.equal(out.status, 502);
    assert.equal(out.body.ok, false);
  });

  await t("per-IP rate limit: the next try after the limit gets 429, another IP is fine", async () => {
    const r = fakeRedis();
    for (let i = 0; i < RATE_MAX; i++) assert.equal((await handleWaitlist({ body: { email: `u${i}@b.co` }, ip: "7.7.7.7" }, r.run, NOW)).status, 200);
    assert.equal((await handleWaitlist({ body: { email: "late@b.co" }, ip: "7.7.7.7" }, r.run, NOW)).status, 429);
    assert.equal(r.hash.has("late@b.co"), false);
    assert.equal((await handleWaitlist({ body: { email: "other@b.co" }, ip: "8.8.8.8" }, r.run, NOW)).status, 200);
  });

  await t("a bad source path falls back to /waitlist", async () => {
    const r = fakeRedis();
    await handleWaitlist({ body: { email: "s@b.co", source: "https://evil.example" }, ip: "9.9.9.9" }, r.run, NOW);
    assert.equal(JSON.parse(r.hash.get("s@b.co")!).source, "/waitlist");
  });

  await t("a new sign-up queues one confirmation; a duplicate, the honeypot and a bad email queue none", async () => {
    const r = fakeRedis();
    const sent: string[] = [];
    const notify = (email: string) => void sent.push(email);
    await handleWaitlist({ body: { email: " New@B.co " }, ip: "10.0.0.1" }, r.run, NOW, notify);
    await handleWaitlist({ body: { email: "new@b.co" }, ip: "10.0.0.2" }, r.run, NOW, notify);
    await handleWaitlist({ body: { email: "bot@b.co", website: "x" }, ip: "10.0.0.3" }, r.run, NOW, notify);
    await handleWaitlist({ body: { email: "nope" }, ip: "10.0.0.4" }, r.run, NOW, notify);
    assert.deepEqual(sent, ["new@b.co"]);
  });

  await t("a notify that throws never turns a stored sign-up into an error", async () => {
    const r = fakeRedis();
    const boom = () => {
      throw new Error("mail down");
    };
    const out = await handleWaitlist({ body: { email: "t@b.co" }, ip: "10.0.0.5" }, r.run, NOW, boom);
    assert.deepEqual(out.body, { ok: true, status: "added" });
    assert.equal(r.hash.has("t@b.co"), true);
  });

  await t("no Gmail settings: the mailer sends nothing and says so", async () => {
    assert.equal(await sendWaitlistConfirmation("a@b.co", NOW, {} as NodeJS.ProcessEnv), false);
  });

  console.log(`${passed} passed`);
})();
