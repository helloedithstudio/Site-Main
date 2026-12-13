import { createHmac } from "node:crypto";

export function retryKey(secret: string) {
  return createHmac("sha256", secret).update("waitlist-retry-v1").digest("hex");
}

export function mailReady(env = process.env) {
  return env.WAITLIST_MAIL_ENABLED === "true" && !!env.GMAIL_USER?.trim() && !!env.GMAIL_APP_PASSWORD?.trim();
}

export function environmentId(env = process.env) {
  const db = (env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || "").trim().replace(/\/$/, "");
  return createHmac("sha256", env.WAITLIST_SECRET ?? "")
    .update(JSON.stringify(["launch-v1", db, env.GMAIL_USER?.trim(), env.NEXT_PUBLIC_SITE_URL?.trim()]))
    .digest("hex");
}

export function retryReport(results: string[], failed: number) {
  const errors = results.filter(r => r === "failed" || r === "expired").length;
  return { ok: errors === 0 && failed === 0, errors, failed, results };
}

export async function checkLaunch(env = process.env, request = fetch, recovery = false) {
  const origin = env.NEXT_PUBLIC_SITE_URL?.trim();
  const secret = env.CRON_SECRET;
  if (!origin || !origin.startsWith("https://") || new URL(origin).origin !== origin ||
      !secret || secret.length < 24 || !mailReady(env) || (env.WAITLIST_SECRET?.length ?? 0) < 32)
    throw new Error("Missing launch configuration");
  const response = await request(origin + "/api/waitlist/status", {
    headers: { Authorization: "Bearer " + secret }, redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Status unavailable");
  const data = await response.json();
  if (data.joinLive !== true || data.inviteOnly !== true || data.onboardingReady !== true ||
      data.mailReady !== true || data.environment !== environmentId(env) || (!recovery && data.failed !== 0))
    throw new Error("Deployment unavailable, unhealthy or mismatched");
}
