import { cronAuthorised } from "@/lib/join/cron";
import { joinConfig } from "@/lib/join/config";
import { INVITE_ONLY, JOIN_LIVE } from "@/lib/join/constants";
import { configuredPipeline } from "@/lib/waitlist";
import { environmentId, mailReady } from "@/lib/waitlistOps";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 24 || !cronAuthorised(req, secret)) return new Response(null, { status: 401 });
  const service = configuredPipeline();
  if (!service) return new Response(null, { status: 503 });
  try {
    const config = joinConfig();
    return Response.json({
      ...await service.counts(), joinLive: JOIN_LIVE, inviteOnly: INVITE_ONLY,
      onboardingReady: config.ok && config.cfg.requireGithub,
      mailReady: mailReady(), environment: environmentId(),
      challengeReady: !!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !!process.env.TURNSTILE_SECRET_KEY,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch { return new Response(null, { status: 503 }); }
}
