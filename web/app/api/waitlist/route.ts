import { after, NextResponse } from "next/server";
import { handleWaitlist, waitlistRun } from "@/lib/waitlist";
import { sendWaitlistConfirmation } from "@/lib/waitlistMail";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  // The confirmation goes out after the response, so a slow mail server never holds up the page.
  const notify = (email: string, at: Date) =>
    after(() => sendWaitlistConfirmation(email, at).catch((e) => console.error("waitlist: confirmation failed", e)));
  const { status, body: out } = await handleWaitlist({ body, ip }, waitlistRun(), new Date(), notify);
  return NextResponse.json(out, { status, headers: { "Cache-Control": "no-store" } });
}
