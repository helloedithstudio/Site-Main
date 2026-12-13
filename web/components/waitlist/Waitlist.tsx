"use client";

// /waitlist: a page of its own (SiteShell drops the preloader, header and menu here; no footer).

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Challenge from "./Challenge";
import Image from "next/image";
import { LOGO } from "@/lib/logo";

import { INVITE_ONLY, JOIN_LIVE } from "@/lib/join/constants";
import { brand } from "@/lib/brand";

const actions = {
  verify: ["One last click.", "Confirm this is your email and we’ll save your place for launch.", "Confirm my email", "You’re on the list. We’ll write when your invitation is ready."],
  invite: ["Your turn to join.", "First, join our Discord server. Then come back here to connect Discord and GitHub and introduce yourself.", "Begin onboarding", ""],
  leave: ["Leave the waitlist?", "We’ll delete your signup and cancel any unused invitation.", "Remove my email", "Your signup has been removed."],
};
function subscribe(change: () => void) {
  window.addEventListener("hashchange", change);
  return () => window.removeEventListener("hashchange", change);
}

type State = { kind: "idle" | "submitting" } | { kind: "added"; message: string; removed?: boolean } | { kind: "error"; message: string };

const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
const LOGO_W = 150;

export default function Waitlist() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [challenge, setChallenge] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const fragment = useSyncExternalStore(subscribe, () => location.hash, () => "");
  const match = /^#(verify|invite|leave)=(.*)$/.exec(fragment);
  const action = match?.[1] as keyof typeof actions | undefined;
  const copy = action ? actions[action] : null;
  const open = !action && JOIN_LIVE && !INVITE_ONLY;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || (!action && sitekey && !challenge)) return;
    setState({ kind: "submitting" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action ? { action, token: match?.[2] } : { email, website, challenge, source: window.location.pathname }),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (res.ok && j.ok) {
        setEmail("");
        if (action === "invite") return location.replace("/join");
        setState({ kind: "added", removed: action === "leave", message: copy?.[3] ?? "Check your inbox. New signups get a confirmation link valid for 24 hours. Already confirmed? Your place is saved." });
        if (action) history.replaceState(null, "", "/waitlist");
      } else setState({ kind: "error", message: j.message ?? "Please try again." });
    } catch {
      setState({ kind: "error", message: "We could not reach the server. Please try again." });
    } finally {
      if (!action && sitekey) {
        setChallenge("");
        setAttempt(n => n + 1);
      }
    }
  }

  const done = state.kind === "added";
  const busy = state.kind === "submitting";

  return (
    <main id="main" className="wl">
      <div className="wl-col">
        <Image
          src="/images/edith-logo.png"
          alt="edith"
          width={LOGO_W}
          height={Math.round((LOGO_W * LOGO.height) / LOGO.width)}
          priority
          className="wl-logo"
        />
        {done ? <h1 className="wl-hook">{state.removed ? "You’re all set." : "See you soon!"}</h1> : copy || open ? (
          <>
            <h1 className="wl-hook">{copy?.[0] ?? "The doors are open."}</h1>
            <p className="wl-sub">{copy?.[1] ?? "Connect Discord and GitHub and tell us what you’d like to build."}</p>
            {open ? <a className="wl-btn" href="/join">Become a Catalyst</a> : (
              <form onSubmit={submit} className="wl-actions">
                {action === "invite" && <a href={brand.discord} target="_blank" rel="noopener noreferrer">Join the Discord server</a>}
                <button className="wl-btn" disabled={busy}>{busy ? "One moment…" : copy?.[2]}</button>
              </form>
            )}
          </>
        ) : (
          <>
            <h1 className="wl-hook">
              A <span className="edith-gradword wl-marble">legion</span> of builders
              <br />
              that runs itself.
            </h1>
            <p className="wl-sub">Bring a half-built project, a question or a skill to share. Leave your email for an invitation to edith.</p>

            <form className="wl-form" onSubmit={submit}>
              <label htmlFor="waitlist-email" className="sr-only">
                Email
              </label>
              <div className={`wl-pill${state.kind === "error" ? " is-error" : ""}`}>
                <input
                  id="waitlist-email"
                  className="wl-input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  required
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={state.kind === "error"}
                  aria-describedby="waitlist-status waitlist-privacy"
                />
                <button type="submit" className="wl-btn" disabled={busy || (!!sitekey && !challenge)} aria-label="Join the waitlist">
                  {busy ? "Joining" : "Join"} <span className="wl-arrow" aria-hidden="true">→</span>
                </button>
              </div>
              {sitekey && <Challenge key={attempt} sitekey={sitekey} onToken={setChallenge} />}
              {/* A trap for bots: people never see or fill this. */}
              <div className="wl-trap" aria-hidden="true">
                <label htmlFor="waitlist-website">Website</label>
                <input id="waitlist-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
            </form>
          </>
        )}
        <div id="waitlist-status" role="status" aria-live="polite" className="wl-status">
          {done && <p>{state.message}</p>}
          {state.kind === "error" ? <p className="wl-err">{state.message}</p> : null}
        </div>

        {!action && !open && !done && <div id="waitlist-privacy" className="wl-privacy">
          One email to confirm, one when your spot opens. Leave from either email before joining.
          <details>
            <summary>Privacy</summary>
            We store your encrypted email, signup time, source and delivery status in Upstash Redis.
            Cloudflare Turnstile checks for bots. A hashed IP counter lasts ten minutes.
            Gmail delivers both messages. We delete unconfirmed entries seven days after the link expires.
            Once you join, only a coded ID, status and dates remain on the waitlist.
          </details>
        </div>}
      </div>
    </main>
  );
}
