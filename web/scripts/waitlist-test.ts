// Tests for the waitlist handler against a fake Redis. Run:  npx tsx scripts/waitlist-test.ts

import assert from "node:assert/strict";
import { handleWaitlist, waitlistRun, RATE_MAX, type Run } from "../lib/waitlist";
import { retryKey, checkLaunch, environmentId, retryReport } from "../lib/waitlistOps";
import { clientIp, verifyChallenge } from "../lib/turnstile";
import { sendLetter } from "../lib/waitlistMail";
import { pipeline, type Letter } from "../lib/waitlistPipeline";

const secret = "test-only".repeat(5);
process.env.WAITLIST_SECRET = secret;

/** Just the commands the handler uses. */
function fakeRedis() {
  const hash = new Map<string, string>();
  const counters = new Map<string, number>();
  const run: Run = async (...cmd) => {
    const [op, ...a] = cmd.map(String);
    if (op === "EVAL" && a[2] === "wl:mail:24h") return 0;
    if (op === "GET") return hash.get(a[0]) ?? null;
    if (op === "EVAL" && a[1] === "1") return counters.set(a[2], (counters.get(a[2]) ?? 0) + 1) && counters.get(a[2]);
    if (op === "EVAL" && a[1] === "5") {
      if ((hash.get(a[2]) ?? "") !== a[7]) return 0;
      if (a[8]) hash.set(a[2], a[8]);
      else hash.delete(a[2]);
      return 1;
    }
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
    const raw = [...r.hash.values()][0];
    assert.equal(raw.includes("kev@example.com"), false);
    assert.equal(JSON.parse(raw).consentAt, NOW.getTime());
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

  await t("a duplicate (any casing) returns the same success and keeps the first record", async () => {
    const r = fakeRedis();
    await handleWaitlist({ body: { email: "a@b.co" }, ip: "3.3.3.3" }, r.run, NOW);
    const out = await handleWaitlist({ body: { email: "A@B.co" }, ip: "3.3.3.3" }, r.run, new Date(NOW.getTime() + 60000));
    assert.deepEqual(out.body, { ok: true, status: "added" });
    assert.equal(r.hash.size, 1);
    assert.equal(JSON.parse([...r.hash.values()][0]).consentAt, NOW.getTime());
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
    assert.equal(JSON.parse([...r.hash.values()][0]).source, "/waitlist");
  });

  await t("a new sign-up queues one confirmation; a duplicate, the honeypot and a bad email queue none", async () => {
    const r = fakeRedis();
    const sent: string[] = [];
    const notify = (email: string) => void sent.push(email);
    await handleWaitlist({ body: { email: " New@B.co " }, ip: "10.0.0.1" }, r.run, NOW, notify);
    await handleWaitlist({ body: { email: "new@b.co" }, ip: "10.0.0.2" }, r.run, NOW, notify);
    await handleWaitlist({ body: { email: "bot@b.co", website: "x" }, ip: "10.0.0.3" }, r.run, NOW, notify);
    await handleWaitlist({ body: { email: "nope" }, ip: "10.0.0.4" }, r.run, NOW, notify);
    assert.equal(sent.length, 1);
  });

  await t("a notify that throws never turns a stored sign-up into an error", async () => {
    const r = fakeRedis();
    const boom = () => {
      throw new Error("mail down");
    };
    const out = await handleWaitlist({ body: { email: "t@b.co" }, ip: "10.0.0.5" }, r.run, NOW, boom);
    assert.deepEqual(out.body, { ok: true, status: "added" });
    assert.equal(r.hash.size, 1);
  });

  await t("verification, retries, invitation and membership are separate, one-use transitions", async () => {
    let now = NOW.getTime();
    const r = fakeRedis();
    const p = pipeline(r.run, secret, "https://example.org", () => now);
    const id = (await p.register("person@example.org", "/waitlist"))!;
    const letters: Letter[] = [];
    const deliver = async (letter: Letter) => { letters.push(letter); };
    assert.equal(await p.invite(id), false);
    assert.equal(await p.dispatch(id, l => sendLetter(l, {} as NodeJS.ProcessEnv)), "failed");
    assert.equal(await p.dispatch(id, deliver), "skip");
    now += 60001;
    await Promise.all([p.dispatch(id, deliver), p.dispatch(id, deliver)]);
    assert.equal(letters.length, 1);
    assert.equal(letters[0].email, "person@example.org");
    const verification = letters[0].link.split("=")[1];
    assert.equal(await p.redeem("invite", verification), undefined);
    assert.ok(await p.redeem("verify", verification));
    assert.equal(await p.redeem("verify", verification), undefined);
    assert.ok(await p.invite(id));
    await p.dispatch(id, deliver);
    const token = letters[1].link.split("=")[1];
    const [first, second] = await Promise.all([p.redeem("invite", token), p.redeem("invite", token)]);
    assert.ok(first?.session);
    assert.equal(second, undefined);
    assert.ok(await p.bind(first.session, "user", "github"));
    assert.equal(await p.bind(first.session, "other", "github"), false);
    assert.ok(await p.bind(first.session, "user", "github", true));
    assert.deepEqual(Object.keys(JSON.parse([...r.hash.values()][0])).sort(),
      ["activatedAt", "consentAt", "invitedAt", "stage", "startedAt", "verifiedAt"]);
    assert.equal(await p.sessionFor(first.session), undefined);
    assert.equal(await p.invite(id, true), false);
  });
  await t("a full send window defers the signup without consuming a retry or shortening verification", async () => {
    let now = NOW.getTime();
    const later = now + 86400000;
    const r = fakeRedis();
    const p = pipeline(async (...args) => args[3] === "wl:mail:24h" && now < later ? later : r.run(...args), secret, "https://example.org", () => now);
    const id = (await p.register("deferred@example.org", "/waitlist"))!;
    let token = "";
    const deliver = async (l: Letter) => { token = l.link.split("=")[1]; };
    assert.equal(await p.dispatch(id, deliver), "deferred");
    assert.equal(JSON.parse([...r.hash.values()][0]).attempts, 0);
    assert.equal(token, "");
    now = later;
    assert.equal(await p.dispatch(id, deliver), "sent");
    now += 86399000;
    assert.ok(await p.redeem("verify", token));
    assert.ok(await p.invite(id));
    assert.equal(await p.dispatch(id, deliver, false), "paused");
  });
  await t("reissue invalidates an older invitation and its browser session", async () => {
    let now = NOW.getTime();
    const p = pipeline(fakeRedis().run, secret, "https://example.org", () => now);
    const id = (await p.register("reissue@example.org", "/waitlist"))!;
    let token = "";
    const capture = async (l: Letter) => { token = l.link.split("=")[1]; };
    await p.dispatch(id, capture);
    await p.redeem("verify", token);
    assert.ok(await p.invite(id));
    await p.dispatch(id, capture);
    now += 7 * 86400000;
    assert.equal(await p.redeem("invite", token), undefined);
    assert.ok(await p.invite(id, true));
    await p.dispatch(id, capture);
    const current = await p.redeem("invite", token);
    assert.ok(current?.session);
    assert.ok(await p.sessionFor(current.session));
    assert.ok(await p.invite(id, true));
    assert.equal(await p.sessionFor(current.session), undefined);
  });

  await t("expired verification is replaceable and unsubscribe deletes the record", async () => {
    let now = NOW.getTime();
    const r = fakeRedis();
    const p = pipeline(r.run, secret, "https://example.org", () => now);
    const id = (await p.register("person@example.org", "/waitlist"))!;
    let letter!: Letter;
    await p.dispatch(id, async l => { letter = l; });
    now += 86400001;
    assert.equal(await p.redeem("verify", letter.link.split("=")[1]), undefined);
    assert.equal(await p.register("person@example.org", "/waitlist"), id);
    await p.dispatch(id, async l => { letter = l; });
    assert.ok(await p.redeem("leave", letter.leave.split("=")[1]));
    assert.equal(r.hash.size, 0);
  });

  await t("a failed attempt, expired delivery or dead letter fails monitoring", async () => {
    assert.equal(retryReport(["sent", "deferred"], 0).ok, true);
    assert.equal(retryReport(["failed"], 0).ok, false);
    assert.equal(retryReport(["expired"], 0).ok, false);
    assert.equal(retryReport([], 1).ok, false);
  });
  await t("the scheduler receives a separate credential scoped to retries", async () => {
    assert.notEqual(retryKey(secret), secret);
    assert.notEqual(retryKey(secret), retryKey(secret + "2"));
  });
  await t("launch checks deployed gates, mail, database and sender before selecting recipients", async () => {
    const env = { NODE_ENV: "test", NEXT_PUBLIC_SITE_URL: "https://test.local", GMAIL_USER: "test@example.org", GMAIL_APP_PASSWORD: "fixture",
      WAITLIST_SECRET: secret, CRON_SECRET: secret, WAITLIST_MAIL_ENABLED: "true", UPSTASH_REDIS_REST_URL: "https://test.local/db" } as NodeJS.ProcessEnv;
    const status = { environment: environmentId(env), joinLive: true, inviteOnly: true, onboardingReady: true, mailReady: true, failed: 0 };
    await checkLaunch(env, async () => Response.json(status));
    for (const change of [{joinLive:false},{inviteOnly:false},{onboardingReady:false},{mailReady:false},{failed:1},{environment:"other"}])
      await assert.rejects(checkLaunch(env, async () => Response.json({ ...status, ...change })));
    await assert.rejects(checkLaunch(env, async () => new Response(null, { status: 403 })));
  });
  await t("signup requires the right Turnstile action and hostname before storing anything", async () => {
    const headers = new Headers({ "x-real-ip": "a", "x-forwarded-for": "b, c" });
    assert.equal(clientIp(headers, true), "a");
    assert.equal(clientIp(headers, false), "b");
    const fake = async () => Response.json({ success: true, hostname: "test.local", action: "waitlist" });
    assert.ok(await verifyChallenge("token", "unknown", "test.local", "secret", fake));
    assert.equal(await verifyChallenge("token", "unknown", "other.test", "secret", fake), false);
    assert.equal(await verifyChallenge("token", "unknown", "test.local", "secret",
      async () => Response.json({ success: true, hostname: "test.local", action: "other" })), false);
    const r = fakeRedis();
    const input = { body: { email: "person@example.org" }, ip: "example" };
    assert.equal((await handleWaitlist(input, r.run, NOW, undefined, secret, async () => false)).status, 400);
    assert.equal((await handleWaitlist(input, r.run, NOW, undefined, secret, async () => { throw Error(); })).status, 503);
    assert.equal(r.hash.size, 0);
  });
  console.log(`${passed} passed`);
})();
