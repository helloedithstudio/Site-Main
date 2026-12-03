"use client";

// /waitlist: a page of its own (SiteShell drops the preloader, header and menu here; no footer).
// Palette and type from docs/affinity-brief.md. Copy approved by Kevin 2026-12-03.

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { LOGO } from "@/lib/logo";

type State = { kind: "idle" | "submitting" } | { kind: "added" | "exists" } | { kind: "error"; message: string };

const LOGO_W = 150;

export default function Waitlist() {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ kind: "submitting" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website, source: window.location.pathname }),
      });
      const j = (await res.json().catch(() => ({}))) as { ok?: boolean; status?: "added" | "exists"; message?: string };
      if (res.ok && j.ok && j.status) setState({ kind: j.status });
      else setState({ kind: "error", message: j.message ?? "Something went wrong. Nothing was saved. Please try again." });
    } catch {
      setState({ kind: "error", message: "We could not reach the server. Nothing was saved. Please try again." });
    }
  }

  const done = state.kind === "added" || state.kind === "exists";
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
        <h1 className="wl-hook">
          A <span className="edith-gradword wl-marble">legion</span> of builders
          <br />
          that runs itself.
        </h1>
        <p className="wl-sub">Joining isn&apos;t open yet. Leave your email and we&apos;ll write when your spot opens.</p>

        {done ? null : (
          <form className="wl-form" onSubmit={submit} noValidate>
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
              <button type="submit" className="wl-btn" disabled={busy} aria-label="Join the waitlist">
                {busy ? "Joining" : "Join"} <span className="wl-arrow" aria-hidden="true">→</span>
              </button>
            </div>
            {/* A trap for bots: people never see or fill this. */}
            <div className="wl-trap" aria-hidden="true">
              <label htmlFor="waitlist-website">Website</label>
              <input id="waitlist-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
          </form>
        )}

        <div id="waitlist-status" role="status" aria-live="polite" className="wl-status">
          {state.kind === "added" ? (
            <p>
              <strong>You&apos;re on the list.</strong> A confirmation is on its way to your inbox.
            </p>
          ) : null}
          {state.kind === "exists" ? (
            <p>
              <strong>You&apos;re already on the list.</strong>
            </p>
          ) : null}
          {state.kind === "error" ? <p className="wl-err">{state.message}</p> : null}
        </div>

        <p id="waitlist-privacy" className="wl-privacy">
          One email to confirm, one when your spot opens. Nothing else.
        </p>
      </div>
    </main>
  );
}
