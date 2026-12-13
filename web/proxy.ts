import { NextResponse, type NextRequest } from "next/server";
import { INVITE_ONLY, JOIN_LIVE } from "@/lib/join/constants";
import { joinGate } from "@/lib/join/gate";

export function proxy(req: NextRequest) {
  const g = joinGate(req.nextUrl.pathname, JOIN_LIVE, INVITE_ONLY);
  if (g.action === "redirect") return NextResponse.redirect(new URL(g.to, req.url), 307);
  if (g.action === "notfound") return new NextResponse(null, { status: 404 });
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static/|_next/webpack-hmr).*)"] };
