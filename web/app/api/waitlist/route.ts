import { after, NextRequest, NextResponse } from "next/server";
import { configuredPipeline, handleWaitlist, waitlistRun } from "@/lib/waitlist";
import { clientIp, verifyChallenge } from "@/lib/turnstile";
import { mailReady } from "@/lib/waitlistOps";
import { sendLetter } from "@/lib/waitlistMail";
import { SESSION, SESSION_SECONDS } from "@/lib/waitlistPipeline";
import { INVITE_ONLY, JOIN_LIVE } from "@/lib/join/constants";

const error = (status: number, message: string) => NextResponse.json({ ok: false, message }, { status });

export async function POST(req: NextRequest) {
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return error(415, "Expected JSON.");
  const reader = req.body?.getReader();
  let raw = "";
  if (reader) {
    const decoder = new TextDecoder();
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      raw += decoder.decode(part.value, { stream: true });
      if (raw.length > 4096) {
        await reader.cancel();
        return error(413, "Please send only your email address.");
      }
    }
  }
  let body;
  try { body = JSON.parse(raw); } catch { return error(400, "Invalid request."); }
  const service = configuredPipeline();
  if (!service) return error(503, "Signups are temporarily unavailable. Please try again later.");
  if (body?.action) {
    if (body.action === "invite" && !JOIN_LIVE) return error(409, "Onboarding is paused. Keep your link for later.");
    try {
      const result = await service.redeem(body.action, String(body.token));
      if (!result) return error(410, "This link has expired or was already used.");
      const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
      if (result.session) response.cookies.set(SESSION, result.session, {
        httpOnly: true, maxAge: SESSION_SECONDS, secure: req.nextUrl.protocol === "https:", sameSite: "lax", path: "/",
      });
      return response;
    } catch { return error(503, "Please try your link again in a minute."); }
  }
  if (JOIN_LIVE && !INVITE_ONLY) return error(409, "Registration is open. Visit the join page.");
  if (process.env.NODE_ENV === "production" && !mailReady())
    return error(503, "Confirmation emails are temporarily unavailable. Please try again later.");
  const ip = clientIp(req.headers, !!process.env.VERCEL);
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const required = process.env.NODE_ENV === "production" || !!sitekey || !!secret;
  if (required && (!sitekey || !secret))
    return error(503, "The signup security check is temporarily unavailable.");
  const challenge = secret ? (token: unknown) => verifyChallenge(token, ip, req.nextUrl.hostname, secret) : undefined;
  const result = await handleWaitlist({ body, ip }, waitlistRun(), new Date(), id => {
    if (!mailReady()) return;
    after(async () => {
      try { await service.dispatch(id, sendLetter); }
      catch { console.error("Waitlist worker unavailable"); }
    });
  }, process.env.WAITLIST_SECRET, challenge);
  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
