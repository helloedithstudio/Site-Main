import { cronAuthorised } from "@/lib/join/cron";
import { JOIN_LIVE } from "@/lib/join/constants";
import { configuredPipeline } from "@/lib/waitlist";
import { mailReady, retryKey, retryReport } from "@/lib/waitlistOps";
import { sendLetter } from "@/lib/waitlistMail";

export const maxDuration = 60;

export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 24 || !(cronAuthorised(req, secret) || cronAuthorised(req, retryKey(secret)))) return new Response(null, { status: 401 });
  const service = configuredPipeline();
  if (!service) return new Response(null, { status: 503 });
  try {
    await service.prune();
    if (!mailReady()) return Response.json({ ok: false, paused: true, ...await service.counts() }, { status: 503 });
    const results = await service.batch(false, 5, sendLetter, JOIN_LIVE);
    const report = retryReport(results, (await service.counts()).failed);
    return Response.json(report, { status: report.ok ? 200 : 503 });
  } catch { return new Response(null, { status: 503 }); }
}
