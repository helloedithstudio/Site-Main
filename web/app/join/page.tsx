import type { Metadata } from "next";
import Join from "@/components/join/Join";
import { cookies } from "next/headers";
import { browserJoin } from "@/lib/join/browser";
import { verifyToken } from "@/lib/join/token";
import "@/styles/join.css";

// A working page for new members, not for search: it stays out of the index and out of the sitemap.
export const metadata: Metadata = {
  title: "Join edith",
  description: "Finish joining edith: a two minute form, due within 24 hours of joining the Discord.",
  robots: { index: false, follow: false },
};

export default async function JoinPage() {
  const token = (await cookies()).get("edith_form")?.value;
  const browser = token ? await browserJoin(false, true) : null;
  const claims = browser && verifyToken(browser.cfg.signingSecret, token, "form");
  const member = claims?.gh ? {
    session: claims.r, u: claims.u, n: claims.n, d: claims.d, e: claims.e, j: claims.j, pm: !!claims.pm,
    gh: { i: claims.gh.i, l: claims.gh.l, n: claims.gh.n },
  } : null;
  return <Join member={member} />;
}
