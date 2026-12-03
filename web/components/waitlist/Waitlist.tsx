"use client";

// /waitlist: one email field. Reuses the join page's shell and form styles (styles/join.css). Copy approved by Kevin 2026-12-03.

import { useState, type FormEvent } from "react";
import Footer from "../Footer";

type State = { kind: "idle" | "submitting" } | { kind: "added" | "exists" } | { kind: "error"; message: string };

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
    <main id="main" className="hb-main">
      <div className="hb-bg" aria-hidden="true" />
      <header className="hb-hero site-max px-20 s:px-0">
        <p className="type-caption uppercase text-gold">Waitlist</p>
        <h1 className="type-display-xl edith-hero-title">
          Get on
          <br />
          the list
        </h1>
        <p className="type-body-lg text-white hb-lead">edith is a club of builders that runs itself. Joining isn&apos;t open yet: leave your email and we&apos;ll write when your spot opens.</p>
      </header>

      <section className="join site-max px-20 s:px-0">
        <form className="join-card" onSubmit={submit} noValidate>
          {done ? null : (
            <>
              <div className="join-field">
                <label htmlFor="waitlist-email">Email</label>
                <input
                  id="waitlist-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={254}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={state.kind === "error"}
                  aria-describedby="waitlist-status waitlist-privacy"
                />
              </div>
              {/* A trap for bots: people never see or fill this. */}
              <div className="join-trap" aria-hidden="true">
                <label htmlFor="waitlist-website">Website</label>
                <input id="waitlist-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
              <button type="submit" className="join-btn" disabled={busy}>
                {busy ? "Joining..." : "Join the waitlist"}
              </button>
            </>
          )}

          <div id="waitlist-status" role="status" aria-live="polite" className="type-body-md text-white">
            {state.kind === "added" ? <h2 className="type-h3">You&apos;re on the list</h2> : null}
            {state.kind === "exists" ? <h2 className="type-h3">You&apos;re already on the list</h2> : null}
            {state.kind === "added" ? <p>A confirmation is on its way to your inbox.</p> : null}
            {state.kind === "error" ? <p className="join-err">{state.message}</p> : null}
          </div>

          <p id="waitlist-privacy" className="type-caption edith-muted">
            We&apos;ll email you once to confirm you&apos;re on the list, and once more when your spot opens. Reply to either email and we&apos;ll remove you.
          </p>
        </form>
      </section>
      <Footer />
    </main>
  );
}
