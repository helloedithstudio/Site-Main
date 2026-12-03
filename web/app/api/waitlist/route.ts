import { NextResponse } from "next/server";
import { handleWaitlist, waitlistRun } from "@/lib/waitlist";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const { status, body: out } = await handleWaitlist({ body, ip }, waitlistRun());
  return NextResponse.json(out, { status, headers: { "Cache-Control": "no-store" } });
}
