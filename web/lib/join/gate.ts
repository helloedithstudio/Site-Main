// While the join flow is not live, the waitlist is the only way in. Pure so scripts/gate-test.ts can check both states.
// Left open on purpose: /api/join/sweep, release and invite-profiles (CRON_SECRET-protected, called by cron and the maintainer).

const PERSON_API = /^\/api\/join\/(start|callback|submit|github\/callback)\/?$/;

export type Gate = { action: "next" } | { action: "redirect"; to: string } | { action: "notfound" };

export function joinGate(pathname: string, live: boolean): Gate {
  if (live) return { action: "next" };
  if (/^\/join\/?$/.test(pathname)) return { action: "redirect", to: "/waitlist" };
  if (PERSON_API.test(pathname)) return { action: "notfound" };
  return { action: "next" };
}

// A Discord join date cannot tell us whether someone was invited. Never
// enforce a deadline when the form is closed or requires an invitation.
export function requireDrySweep(live: boolean, inviteOnly: boolean, requested: boolean) {
  return !live || inviteOnly || requested;
}
