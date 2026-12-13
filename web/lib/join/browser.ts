import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { joinConfig } from "./config";
import { INVITE_ONLY } from "./constants";
import { SESSION } from "../waitlistPipeline";
import { configuredPipeline } from "../waitlist";

// Derive a different token-signing key per browser journey. Both OAuth callbacks
// and the final form must carry the same browser and invitation cookies.
export async function browserJoin(start = false, readOnly = false) {
  const config = joinConfig();
  // A launch invitation cannot be completed with only one provider.
  if (!config.ok || !config.cfg.requireGithub) return null;
  const jar = await cookies();
  const session = jar.get(SESSION)?.value ?? "";
  const service = session ? configuredPipeline() : null;
  if (session && !service) return null;
  if (session && !await service?.sessionFor(session)) {
    if (!readOnly) jar.delete(SESSION);
    return null;
  }
  const browser = start ? randomBytes(32).toString("hex") : jar.get("edith_flow")?.value;
  if (!browser) return null;
  const cfg = config.cfg;
  if (start) jar.set("edith_flow", browser, {
    sameSite: "lax", httpOnly: true, secure: cfg.siteUrl.startsWith("https:"), maxAge: 3 * 3600, path: "/",
  });
  cfg.signingSecret = createHmac("sha256", cfg.signingSecret).update(JSON.stringify([browser, session])).digest("hex");
  return {
    cfg,
    profileOnly: INVITE_ONLY && !session,
    bind: service ? (discord: string, github: string, complete: boolean) => service.bind(session, discord, github, complete) : undefined,
  };
}
