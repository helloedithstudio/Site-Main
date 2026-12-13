// Join lock and waitlist email checks. Run:  npx tsx scripts/gate-test.ts
import assert from "node:assert/strict";
import { joinGate, requireDrySweep } from "../lib/join/gate";
import { waitlistEmail } from "../lib/waitlistEmail";

const LOCKED = ["/api/join/start", "/api/join/callback", "/api/join/submit", "/api/join/github/callback"];
const OPEN = ["/api/join/sweep", "/waitlist", "/api/waitlist", "/api/waitlist/status", "/api/waitlist/retry", "/images/edith-logo.png", "/fonts/funnel-display-latin.woff2"];
for (const path of ["/", "/docs", "/legion/", "/joined", "/studio", "/anything"]) {
  assert.deepEqual(joinGate(path, false), { action: "redirect", to: "/waitlist" });
  assert.equal(joinGate(path, true, true).action, "redirect");
  assert.equal(joinGate(path, true).action, "next");
}
assert.equal(joinGate("/join", true, true).action, "next");
assert.equal(joinGate("/api/pitch", false).action, "notfound");

assert.deepEqual(joinGate("/join", false), { action: "redirect", to: "/waitlist" });
assert.deepEqual(joinGate("/join/", false), { action: "redirect", to: "/waitlist" });
for (const p of LOCKED) assert.equal(joinGate(p, false).action, "notfound", p);
for (const p of OPEN) assert.equal(joinGate(p, false).action, "next", p);
for (const p of ["/join", ...LOCKED, ...OPEN]) assert.equal(joinGate(p, true).action, "next", "live " + p);
assert.ok(requireDrySweep(false, false, false));
assert.ok(requireDrySweep(false, true, false));
assert.ok(requireDrySweep(true, true, false));
assert.ok(requireDrySweep(true, false, true));
assert.equal(requireDrySweep(true, false, false), false);
console.log("PASS  join gate and restricted Discord sweeps");

const bad = `"><script>alert(1)</script>@x.com`;
const m = waitlistEmail({ email: bad, link: "https://example.org/verify", leave: "https://example.org/leave", invite: false, joinedAt: "2026-12-03T10:00:00Z" });
assert.ok(m.html.includes("Confirm my email") && m.html.includes("24 hours"));
assert.ok(m.html.includes("&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;@x.com"));
assert.ok(!m.html.includes("<script"));
assert.ok(m.html.includes("3 December 2026") && m.subject.includes("Confirm") && m.text.includes("https://example.org/verify") && !(m.html + m.text).includes("DRAFT"));
assert.ok(m.text.includes(bad));
const invitation = waitlistEmail({ email: "test@example.org", link: "https://example.org/start", leave: "https://example.org/leave", invite: true, joinedAt: "2026-12-03T10:00:00Z" });
for (const version of [invitation.html, invitation.text]) {
  assert.ok(version.includes("Welcome to the Legion."));
  assert.ok(version.includes("https://example.org/start") && version.includes("https://example.org/leave"));
}
for (const message of [m, invitation]) {
  assert.doesNotMatch(message.html, /<img\b|url\(/i);
  assert.ok(message.html.includes("edith<span"));
  assert.deepEqual([...message.html.matchAll(/href="([^"]+)"/g)].map(match => match[1]),
    [message === invitation ? "https://example.org/start" : "https://example.org/verify", "https://example.org/leave"]);
  assert.ok(message.text.includes("https://example.org/leave"));
}
console.log("PASS  waitlist email and Legion invitation");
