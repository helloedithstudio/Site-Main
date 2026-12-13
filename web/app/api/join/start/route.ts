import { NextResponse } from "next/server";
import { browserJoin } from "@/lib/join/browser";
import { startUrl } from "@/lib/join/flow";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Sends the person to Discord to sign in (identify only). If the join system is not switched on yet, back to the form page.
export async function GET() {
  const c = await browserJoin(true);
  if (!c) return NextResponse.redirect(`${brand.siteUrl}/join?status=unavailable`, 303);
  return NextResponse.redirect(startUrl(c.cfg), 303);
}
