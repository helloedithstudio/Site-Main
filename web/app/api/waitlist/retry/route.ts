import { cronAuthorised } from "@/lib/join/cron";
import { JOIN_LIVE } from "@/lib/join/constants";
import { configuredPipeline } from "@/lib/waitlist";
import { sendLetter } from "@/lib/waitlistMail";

export const maxDuration = 60;

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 24 || !cronAuthorised(req, secret)) return new Response(null, { status: 401 });
  const service = configuredPipeline();
  if (!service) return new Response(null, { status: 503 });
  try {
    await service.prune();
    const results = await service.batch(false, 5, async letter => {
      if (letter.invite && !JOIN_LIVE) throw new Error("Onboarding paused");
      await sendLetter(letter);
    });
    return Response.json({ results });
  } catch { return new Response(null, { status: 503 }); }
}
