// The waitlist: an email, stored once, nothing sent. One hash in the same Upstash Redis the join flow uses (field = email).
// Server only. The handler takes the Redis runner as an argument so scripts/waitlist-test.ts can run it against a fake.

import { createHash } from "node:crypto";
import { upstash } from "./join/store";

export type Run = (...cmd: (string | number)[]) => Promise<unknown>;
export type WaitlistResult = { status: number; body: { ok: boolean; status?: "added" | "exists"; message?: string } };

export const MAX_EMAIL = 254;
export const RATE_MAX = 5; // sign-ups per address per window
export const RATE_WINDOW_SECONDS = 600;
const HASH = "waitlist";
const EMAIL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)+$/;

/** The store, from the same env names the join flow uses. Null when it is not configured. */
export function waitlistRun(env: NodeJS.ProcessEnv = process.env): Run | null {
  const storeUrl = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || "").trim().replace(/\/$/, "");
  const storeToken = (env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || "").trim();
  return storeUrl && storeToken ? upstash({ storeUrl, storeToken }) : null;
}

const fail = (status: number, message: string): WaitlistResult => ({ status, body: { ok: false, message } });

export async function handleWaitlist(
  input: { body: unknown; ip: string },
  run: Run | null,
  now = new Date(),
  notify?: (email: string, at: Date) => void,
): Promise<WaitlistResult> {
  const b = (input.body && typeof input.body === "object" ? input.body : {}) as Record<string, unknown>;

  // Honeypot: a person never sees this field. Answer like a success so a bot learns nothing; nothing is stored.
  if (typeof b.website === "string" && b.website !== "") return { status: 200, body: { ok: true, status: "added" } };

  if (!run) return fail(503, "The waitlist is not switched on yet. Nothing was saved. Please try again later.");

  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  if (!email || email.length > MAX_EMAIL || !EMAIL.test(email)) return fail(400, "That does not look like an email address.");
  const source = typeof b.source === "string" && /^\/[a-z0-9/_-]{0,99}$/i.test(b.source) ? b.source : "/waitlist";

  try {
    // Per-IP limit, keyed by a hash so no raw address is stored. shortcut: fixed window, not sliding; fine for a signup form.
    const key = "wlrl:" + createHash("sha256").update(input.ip).digest("hex").slice(0, 24);
    const hits = Number(await run("INCR", key));
    if (hits === 1) await run("EXPIRE", key, RATE_WINDOW_SECONDS);
    if (hits > RATE_MAX) return fail(429, "Too many tries. Please wait a few minutes.");

    // HSETNX is atomic: 1 = new, 0 = already there. One person, one entry, so one confirmation email per address, ever.
    const added = Number(await run("HSETNX", HASH, email, JSON.stringify({ at: now.toISOString(), source }))) === 1;
    if (added) {
      try {
        notify?.(email, now);
      } catch (e) {
        console.error("waitlist: confirmation not queued", e); // the sign-up is stored either way
      }
    }
    return { status: 200, body: { ok: true, status: added ? "added" : "exists" } };
  } catch {
    return fail(502, "We could not save that just now. Nothing was saved. Please try again in a minute.");
  }
}
