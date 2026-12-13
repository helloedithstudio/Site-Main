import { pipeline } from "./waitlistPipeline";
import { brand } from "./brand";

import { createHash } from "node:crypto";
import { upstash } from "./join/store";

export type Run = (...cmd: (string | number)[]) => Promise<unknown>;
export type WaitlistResult = { status: number; body: { ok: boolean; status?: "added"; message?: string } };

export const MAX_EMAIL = 254;
export const RATE_MAX = 5; // sign-ups per address per window
export const RATE_WINDOW_SECONDS = 600;

const EMAIL = /^[a-z0-9_+.%'-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

/** The store, from the same env names the join flow uses. Null when it is not configured. */
export function waitlistRun(env: NodeJS.ProcessEnv = process.env): Run | null {
  const storeUrl = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || "").trim().replace(/\/$/, "");
  const storeToken = (env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || "").trim();
  return storeUrl && storeToken ? upstash({ storeUrl, storeToken }) : null;
}

export function configuredPipeline() {
  const run = waitlistRun();
  const secret = process.env.WAITLIST_SECRET ?? "";
  if (!run || secret.length < 32) return null;
  return pipeline(run, secret, new URL(brand.siteUrl).origin);
}

const fail = (status: number, message: string): WaitlistResult => ({ status, body: { ok: false, message } });

export async function handleWaitlist(
  input: { body: unknown; ip: string },
  run: Run | null,
  now = new Date(),
  notify?: (id: string) => void,
  secret = process.env.WAITLIST_SECRET ?? "",
  challenge?: (token: unknown) => Promise<boolean>,
): Promise<WaitlistResult> {
  const b = (input.body && typeof input.body === "object" ? input.body : {}) as Record<string, unknown>;

  // Honeypot: a person never sees this field. Answer like a success so a bot learns nothing; nothing is stored.
  if (typeof b.website === "string" && b.website !== "") return { status: 200, body: { ok: true, status: "added" } };

  if (!run || secret.length < 32) return fail(503, "The waitlist is not switched on yet. Nothing was saved. Please try again later.");

  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  if (!email || email.length > MAX_EMAIL || !EMAIL.test(email)) return fail(400, "That does not look like an email address.");
  const source = typeof b.source === "string" && /^\/[a-z0-9/_-]{0,99}$/i.test(b.source) ? b.source : "/waitlist";

  try {
    // Per-IP limit, keyed by a hash so no raw address is stored. shortcut: fixed window, not sliding; fine for a signup form.
    const key = "wlrl:" + createHash("sha256").update(input.ip).digest("hex").slice(0, 24);
    const hits = Number(await run("EVAL", "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n", 1, key, RATE_WINDOW_SECONDS));
    if (hits > RATE_MAX) return fail(429, "Too many tries. Please wait a few minutes.");

    if (challenge) {
      try {
        if (!await challenge(b.challenge)) return fail(400, "Please complete the security check again.");
      } catch { return fail(503, "The security check is unavailable. Please try again shortly."); }
    }

    const id = await pipeline(run, secret, brand.siteUrl, () => now.getTime()).register(email, source);
    if (id) {
      try { notify?.(id); } catch { /* The scheduled worker will pick it up. */ }
    }
    return { status: 200, body: { ok: true, status: "added" } };
  } catch {
    return fail(502, "We could not save that just now. Please try again in a minute.");
  }
}
