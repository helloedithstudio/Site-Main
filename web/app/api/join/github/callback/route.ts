import { NextResponse } from "next/server";
import { browserJoin } from "@/lib/join/browser";
import { FORM_TOKEN_HOURS, handleGithubCallback } from "@/lib/join/flow";
import { brand } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Exchange the OAuth result for a browser-bound form session.
export async function GET(req: Request) {
  const c = await browserJoin();
  if (!c) return NextResponse.redirect(`${brand.siteUrl}/join?status=unavailable`, 303);
  const q = new URL(req.url).searchParams;
  const r = await handleGithubCallback(c.cfg, { code: q.get("code"), state: q.get("state"), error: q.get("error") });
  const target = new URL(r.redirect);
  if (target.origin !== new URL(c.cfg.siteUrl).origin) return NextResponse.redirect(r.redirect, 303);
  const token = new URLSearchParams(target.hash.slice(1)).get("t");
  if (!token) return NextResponse.redirect(target, 303);
  target.hash = "";
  const response = NextResponse.redirect(target, 303);
  response.cookies.set("edith_form", token, {
    httpOnly: true, sameSite: "lax", secure: target.protocol === "https:", path: "/", maxAge: FORM_TOKEN_HOURS * 3600,
  });
  return response;
}
