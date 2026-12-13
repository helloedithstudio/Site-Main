// Keep the public release separate from the invitation-only onboarding pilot.
const launchRoutes = new Set([
  "/waitlist", "/api/waitlist", "/api/waitlist/status", "/api/waitlist/retry",
  "/api/join/sweep", "/robots.txt", "/sitemap.xml", "/opengraph-image", "/twitter-image",
  "/opengraph-image.jpg", "/twitter-image.jpg", "/favicon.ico", "/_next/image",
  "/images/edith-logo.png", "/images/marble-word.webp",
]);

export type Gate = { action: "next" } | { action: "redirect"; to: string } | { action: "notfound" };

export function joinGate(pathname: string, live: boolean, inviteOnly = false): Gate {
  if (live && !inviteOnly) return { action: "next" };
  const path = pathname.replace(/\/$/, "");
  if (launchRoutes.has(path) || path.startsWith("/fonts/") || /^\/images\/dato\/favicon-\d+\.png$/.test(path))
    return { action: "next" };
  if (live && (path === "/join" || path.startsWith("/api/join/"))) return { action: "next" };
  if (path === "/api" || path.startsWith("/api/")) return { action: "notfound" };
  return { action: "redirect", to: "/waitlist" };
}

// A Discord join date cannot tell us whether someone was invited. Never
// enforce a deadline when the form is closed or requires an invitation.
export function requireDrySweep(live: boolean, inviteOnly: boolean, requested: boolean) {
  return !live || inviteOnly || requested;
}
