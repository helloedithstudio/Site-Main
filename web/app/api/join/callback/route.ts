import { NextResponse } from "next/server";
import { browserJoin } from "@/lib/join/browser";
import { handleCallback } from "@/lib/join/flow";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Discord sends the person back here with a one-time code. We check the signed state, ask Discord who they are, and
// hand them a short-lived signed form token in the address fragment. The browser cookie binds both sign-ins.
export async function GET(req: Request) {
  const c = await browserJoin();
  if (!c) return NextResponse.redirect(`${brand.siteUrl}/join?status=unavailable`, 303);
  const q = new URL(req.url).searchParams;
  const r = await handleCallback(c.cfg, { code: q.get("code"), state: q.get("state"), error: q.get("error") }, c);
  return NextResponse.redirect(r.redirect, 303);
}
