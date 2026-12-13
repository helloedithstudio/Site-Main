import { NextRequest, NextResponse } from "next/server";
import { browserJoin } from "@/lib/join/browser";
import { matchesFormSession } from "@/lib/join/token";
import { handleSubmit } from "@/lib/join/flow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BODY = 8_000;

export async function POST(req: NextRequest) {
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      req.headers.get("sec-fetch-site") === "cross-site")
    return NextResponse.json({ ok: false, message: "Please submit from the join page." }, { status: 403 });
  const c = await browserJoin();
  if (!c) return NextResponse.json({ ok: false, state: "expired" }, { status: 401 });
  if (req.headers.get("origin") !== new URL(c.cfg.siteUrl).origin)
    return NextResponse.json({ ok: false, message: "Please use the original join page." }, { status: 403 });
  const text = await req.text();
  if (text.length > MAX_BODY) return NextResponse.json({ ok: false, message: "That is too much text." }, { status: 413 });
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, message: "Something went wrong. Please try again." }, { status: 400 });
  }
  const payload = body as { fields?: unknown; session?: string } | null;
  const token = req.cookies.get("edith_form")?.value;
  if (!matchesFormSession(c.cfg.signingSecret, token, payload?.session))
    return NextResponse.json({ ok: false, state: "expired" }, { status: 401 });
  const r = await handleSubmit(c.cfg, { fields: payload?.fields, token }, c);
  const response = NextResponse.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
  if (r.body.ok) {
    response.cookies.delete("edith_form");
    response.cookies.delete("edith_flow");
    response.cookies.delete("edith_invitation");
  }
  return response;
}
