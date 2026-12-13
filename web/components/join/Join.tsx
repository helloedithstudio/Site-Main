"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { brand } from "@/lib/brand";
import { legionInterests } from "@/lib/legion";
import { INVITE_ONLY, JOIN_HOURS } from "@/lib/join/constants";
import { validateForm } from "@/lib/join/form";

type Status = "invitation" | "unavailable" | "not-member" | "done" | "expired" | "cancelled" | "error" | "account-young" | "github-young" | "github-type" | "github-taken" | "discord-linked";

type Note = { days?: number; until?: number };
const dateOf = (ms?: number) => (ms ? new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "");
/** The "too new" pages say exactly when the account becomes old enough, and what happens to the 24 hours meanwhile. */
const tooNew = (what: string) => (n: Note) =>
  `To keep the community free of fake accounts, a ${what} account must be at least ${n.days ?? "a few"} days old. ${n.until ? `Yours will be old enough on ${dateOf(n.until)}. ` : ""}` +
  "Try again when the account is eligible, or ask a Maintainer in Discord for help.";

const MESSAGES: Record<Status, { title: string; text: string | ((n: Note) => string); action: "discord" | "start" | "none" }> = {
  invitation: { title: "You’ll need your invitation", text: "Open the invitation in your email in this browser, then continue with Discord.", action: "none" },
  unavailable: { title: "The form is not switched on yet", text: "New members will get a message on Discord with a link here as soon as it is. Nothing is needed from you right now.", action: "discord" },
  "not-member": { title: "Join the Discord first", text: "We could not find you in the server. Join with the link below, then come back here to complete your form.", action: "discord" },
  done: { title: "You are already a Catalyst", text: "Your form is complete. Nothing more to do here.", action: "discord" },
  expired: { title: "That sign-in has expired", text: "Start again and it will take a moment.", action: "start" },
  cancelled: { title: "Sign-in cancelled", text: "You need to sign in with Discord so we know which member you are. We only read your username.", action: "start" },
  error: { title: "Something went wrong", text: "Discord or GitHub did not answer as expected. Please try again in a minute.", action: "start" },
  "account-young": { title: "Your Discord account is too new", text: tooNew("Discord"), action: "none" },
  "github-young": { title: "Your GitHub account is too new", text: tooNew("GitHub"), action: "none" },
  "github-type": { title: "That is not a personal GitHub account", text: "It looks like an organisation or a bot. Sign in with your own personal GitHub account.", action: "start" },
  "github-taken": { title: "That GitHub account is already used", text: "It is linked to another member, and each person has one entry. If that was you on another Discord account, ask a Core member for help. If someone else is using your GitHub account, please tell us.", action: "none" },
  "discord-linked": { title: "This Discord account is linked to another GitHub account", text: "Sign in with the GitHub account you used before, or ask a Core member in the Discord for help.", action: "start" },
};

const paths = [
  { label: "Find a collaborator", channel: "find-a-team", prompt: "Describe the part you’d love someone else to build with you." },
  { label: "Get feedback", channel: "wip", prompt: "Share an unfinished piece and ask about the one decision you’re torn over." },
  { label: "Learn something", channel: "rubber-duck", prompt: "Tell us what you tried, what you expected and where things got interesting." },
  { label: "Help someone", channel: "rubber-duck", prompt: "Pick an unanswered question. A hint from someone who’s been there goes a long way." },
  { label: "Explore an idea", channel: "brainstorm", prompt: "What’s a tiny frustration you wish someone would fix?" },
];
const steps = ["Your name", "Interests", "First conversation", "Profile", "Review"];
const fields = ["name", "interests", "", "portfolio", "rulesAck"];
type Member = { session: string; u: string; n: string; d: string; j: string; e: number; pm: boolean; gh: { i: string; l: string; n: string } };

export default function Join({ member }: { member: Member | null }) {
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [note, setNote] = useState<Note>({});
  const [goal, setGoal] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const [banner, setBanner] = useState("");
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({
    name: member?.d || member?.gh.n || member?.n || "", interests: [] as string[],
    portfolio: "", x: "", about: "", rulesAck: false, listPublicly: false, website: "",
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const key = member ? "edith-draft-" + member.u : "";
  const profile = member?.pm;
  const selected = paths[goal];
  const firstName = form.name.trim().split(/\s+/)[0];
  const interest = form.interests.join(" · ");
  const intro = "Hi, I’m " + form.name.trim() + ". I’m interested in " + new Intl.ListFormat("en").format(form.interests) + "." +
    (form.about.trim() ? " " + form.about.trim() : "") + (selected ? " I’m here to " + selected.label.toLowerCase() + "." : "");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const q = new URLSearchParams(location.search);
      const code = q.get("status");
      if (code && Object.hasOwn(MESSAGES, code)) {
        setStatus(code as Status);
        setNote({ days: Number(q.get("days")), until: Number(q.get("until")) });
      } else if (member) {
        try {
          const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
          if (saved?.expires > Date.now() && saved.githubId === member.gh.i && saved.profile === member.pm) {
            const { name, interests, about, portfolio, x } = saved.fields;
            if ([name, about, portfolio, x].every(v => typeof v === "string") && Array.isArray(interests)) {
              setForm(f => ({ ...f, name, about, portfolio, x, interests: legionInterests.filter(i => interests.includes(i)) }));
              if (Number.isInteger(saved.goal) && paths[saved.goal]) setGoal(saved.goal);
              if (Number.isInteger(saved.step) && steps[saved.step]) setStep(saved.step);
            }
          }
        } catch { /* Continue without a draft if storage is disabled. */ }
      }
      setReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, member]);

  useEffect(() => {
    if (!member || !ready || complete || status) return;
    const { name, interests, portfolio, x, about } = form;
    try {
      sessionStorage.setItem(key, JSON.stringify({
        fields: { name, interests, portfolio, x, about }, goal, step,
        githubId: member.gh.i, expires: member.e, profile: member.pm,
      }));
    } catch { /* Drafts are optional. */ }
  }, [member, ready, complete, status, form, goal, step, key]);

  useEffect(() => {
    if (!ready || !heading.current) return;
    heading.current.focus({ preventScroll: true });
    document.getElementById("main")?.scrollIntoView({ block: "start" });
  }, [ready, step, complete, status]);

  function move(to: number) {
    setBanner("");
    setStep(profile && to === 2 ? (step === 1 ? 3 : 1) : to);
  }

  function invalid(errors: Record<string, string>) {
    const name = Object.keys(errors)[0];
    const target = fields.indexOf(name === "x" ? "portfolio" : name);
    if (target >= 0) setStep(target);
    setBanner(errors[name]);
    requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById("join-" + name)?.focus()));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!member || busy) return;
    const result = validateForm(form, { githubLogin: member.gh.l });
    if (!result.ok) {
      const relevant = Object.entries(result.errors).filter(([k]) => step === 4 || fields[step] === k || (step === 3 && k === "x"));
      if (relevant.length) return invalid(Object.fromEntries(relevant));
    }
    if (step < 4) return move(step + 1);
    setBusy(true);
    setBanner("");
    try {
      const res = await fetch("/api/join/submit", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: form, session: member.session }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        try { sessionStorage.removeItem(key); } catch { /* No storage */ }
        setComplete(true);
      } else if (data.errors) invalid(data.errors);
      else if (data.state === "expired" || res.status === 401) setStatus("expired");
      else setBanner(data.message ?? "We couldn’t save this yet. Please try again.");
    } catch { setBanner("We couldn’t confirm the save. Check your connection and try again."); }
    finally { setBusy(false); }
  }

  const info = status && MESSAGES[status];
  const title = !ready ? "One moment…" : info ? info.title : !member ? "Welcome to edith." :
    complete ? (profile ? "Profile saved." : "You’re a Catalyst, " + firstName + ".") : [
      "What should we call you?", "What draws you in, " + firstName + "?",
      "Where would you like to start?", "What’s on your workbench?", "Does this feel like you?",
    ][step];
  const editing = ready && member && !complete && !status;
  const visibleSteps = steps.filter((_, i) => !profile || i !== 2);
  const index = visibleSteps.indexOf(steps[step]);

  return (
    <main id="main" className="arrival">
      <header>
        <Link href="/" aria-label="Edith home"><Image src="/images/edith-logo.png" width={94} height={44} alt="edith" /></Link>
        {editing && <span>{index + 1} / {visibleSteps.length} · {steps[step]}</span>}
        <a href="/docs" target="_blank" rel="noopener noreferrer">Handbook ↗</a>
      </header>
      {editing && <div className="arrival-track"><div style={{ width: ((index + 1) / visibleSteps.length * 100) + "%" }} /></div>}
      <section>
        <div className="arrival-mark" data-stage={complete ? "end" : editing ? step : "start"} aria-hidden="true">
          {member && !complete && <span>{Array.from(form.name.trim())[0]?.toUpperCase()}</span>}
        </div>
        <div className="arrival-page" key={status || (complete ? "done" : step)}>
          <h1 ref={heading} tabIndex={-1}>{title}</h1>
          {info && <>
            <p>{typeof info.text === "function" ? info.text(note) : info.text}</p>
            {status === "invitation" && <a className="arrival-primary" href="/waitlist">Join the waitlist</a>}
            {info.action === "discord" && <a className="arrival-primary" href={brand.discord} target="_blank" rel="noopener noreferrer">Open Discord</a>}
            {(info.action === "start" || status === "not-member") && <a className="arrival-primary" href="/api/join/start">Try signing in again</a>}
          </>}
          {ready && !member && !info && <>
            <p>Bring the side project that’s been sitting in a folder for months. Let’s find someone to open it with.</p>
            <a className="arrival-primary" href="/api/join/start">Continue with Discord</a>
            <small>Already in our server? Connect Discord, then GitHub. We read your public profiles only.</small>
            <a className="arrival-link" href={brand.discord} target="_blank" rel="noopener noreferrer">New here? Join the Discord server first ↗</a>
          </>}
          {editing && <form onSubmit={submit} noValidate>
            <fieldset disabled={busy}>
              {step === 0 && <>
                <p>We found you on Discord as {member.n} and on GitHub as @{member.gh.l}. Pick the name you’d like people to use.</p>
                <input id="join-name" aria-label="Display name" autoComplete="name" maxLength={60} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                <a className="arrival-link" href="/api/join/start">Use different accounts</a>
              </>}
              {step === 1 && <>
                <p>Choose as many as you like. You can be curious about something you haven’t built yet.</p>
                <div className="arrival-chips" id="join-interests" tabIndex={-1}>
                  {legionInterests.map(i => {
                    const active = form.interests.includes(i);
                    return <button key={i} type="button" aria-pressed={active} onClick={() => setForm({ ...form,
                      interests: active ? form.interests.filter(v => v !== i) : [...form.interests, i],
                    })}>{active ? "✓ " : "+ "}{i}</button>;
                  })}
                </div>
              </>}
              {step === 2 && <>
                <p>We’ll suggest a first conversation. This choice stays in your tab.</p>
                <div className="arrival-chips">{paths.map((path, i) =>
                  <button key={path.label} type="button" aria-pressed={i === goal} onClick={() => setGoal(goal === i ? -1 : i)}>{path.label}</button>)}</div>
                {selected && <small role="status">Try #{selected.channel} · {selected.prompt}</small>}
              </>}
              {step === 3 && <>
                <p>One sentence is plenty. Everything here is optional.</p>
                <label>Current project<input id="join-about" maxLength={160} placeholder="A little tool that…" value={form.about} onChange={e => setForm({ ...form, about: e.target.value })} /></label>
                <label>Website<input id="join-portfolio" inputMode="url" maxLength={300} placeholder="https://" value={form.portfolio} onChange={e => setForm({ ...form, portfolio: e.target.value })} /></label>
                <label>X profile<input id="join-x" maxLength={120} placeholder="@handle" value={form.x} onChange={e => setForm({ ...form, x: e.target.value })} /></label>
              </>}
              {step === 4 && <>
                <div className="arrival-preview">
                  <strong>{form.name} · @{member.gh.l}</strong>
                  <span>{interest}</span>
                  {form.about && <span>{form.about}</span>}
                  <span>{[form.portfolio, form.x].filter(Boolean).join(" · ")}</span>
                </div>
                <label><input type="checkbox" checked={form.listPublicly} onChange={e => setForm({ ...form, listPublicly: e.target.checked })} />
                  <span>Show my profile details and GitHub picture on the public <a href="/legion" target="_blank" rel="noopener noreferrer">Legion page</a> (optional).{profile ? " Leave this off to remove a previous Catalyst listing." : ""}</span></label>
                <label><input type="checkbox" id="join-rulesAck" checked={form.rulesAck} onChange={e => setForm({ ...form, rulesAck: e.target.checked })} />
                  <span>I’ve read the <a href="/docs#rules" target="_blank" rel="noopener noreferrer">community rules</a>.</span></label>
                <small>Your profile details go to a private Discord channel for review. We keep your account pairing and membership details. <a href="/docs#privacy" target="_blank" rel="noopener noreferrer">Privacy</a></small>
              </>}
              <input hidden tabIndex={-1} autoComplete="off" value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} />
              {banner && <p className="arrival-error" role="alert">{banner}</p>}
              <div className="arrival-actions">
                {step > 0 && <button type="button" onClick={() => move(step - 1)}>Back</button>}
                <button type="submit" className="arrival-primary">{busy ? "Saving…" : step === 4 ? (profile ? "Save profile" : "Become a Catalyst") : step === 3 ? "Review profile" : step === 2 && !selected ? "Skip for now" : "Continue"}</button>
              </div>
            </fieldset>
          </form>}
          {complete && <>
            {!profile && <>
              <p>{selected ? "Start in #" + selected.channel + ". " + selected.prompt : "Take your first idea to #brainstorm. Even a rough sketch is welcome."}</p>
              <div className="arrival-preview">{intro}</div>
              <button className="arrival-link" onClick={async () => {
                try { await navigator.clipboard.writeText(intro); setCopied(true); }
                catch { setBanner("Select the introduction above to copy it manually."); }
              }}>{copied ? "Introduction copied" : "Copy my introduction"}</button>
              {banner && <small role="status">{banner}</small>}
            </>}
            <a className="arrival-primary" href={profile ? "/legion" : brand.discord}>{profile ? "See the Legion" : "Open Discord"}</a>
          </>}
        </div>
      </section>
      <footer>{editing && !profile ? (INVITE_ONLY ? "This invitation session lasts 48 hours from opening." : "Finish within " + JOIN_HOURS + " hours of joining Discord.") : "edith community"}</footer>
    </main>
  );
}
