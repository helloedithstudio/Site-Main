// The waitlist confirmation email (sent by lib/waitlistMail.ts). Table layout and inline CSS so Gmail keeps it.
const SITE = "https://edith-plum.vercel.app";
const LETTERS = `${SITE}/images/edith-logo.png`; // the light wordmark (cream letters, red dot, no STUDIO): always sits on black
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const dateOf = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
};


const FOOT = "edith · a legion of builders that runs itself";

export function waitlistEmail({ email, joinedAt, link, leave, invite }: { email: string; joinedAt: string; link: string; leave: string; invite: boolean }) {
  const when = dateOf(joinedAt);
  const subject = invite ? "Your invitation to the Legion" : "Confirm your place on the edith waitlist";
  const action = invite ? "Start onboarding" : "Confirm my email";
  const PARAS = invite ? [
    "Welcome to the Legion. Bring a rough sketch, a stubborn bug, or a question you’ve been saving for the right person.",
    "Open this invitation within seven days. Join the Discord server, connect Discord and GitHub, then choose what to share with the community. You become a Catalyst when you finish the form.",
  ] : [
    "Confirm this address within 24 hours and we’ll write once more when your invitation is ready.",
    "If you didn’t request this, you can ignore this email.",
  ];
  const p = (t: string) => `<p style="margin:0 0 16px;font:16px/1.5 ${FONT};color:#1d1d1f">${esc(t)}</p>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#ffffff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff"><tr><td align="center" style="padding:0">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
<tr><td style="background:#000000;padding:20px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="left" valign="middle"><img src="${LETTERS}" width="96" alt="edith" style="display:block;border:0;width:96px;height:auto"></td>
<td align="right" valign="middle" style="font:300 28px/1 ${FONT};color:#c7c7cc">Waitlist</td>
</tr></table></td></tr>
<tr><td style="padding:12px 28px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f5f7;border-radius:14px"><tr>
<td width="112" valign="middle" style="padding:20px 0 20px 20px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#000000" style="background:#000000;border-radius:14px;padding:30px 14px"><img src="${LETTERS}" width="60" alt="" style="display:block;border:0;width:60px;height:auto"></td></tr></table></td>
<td valign="middle" style="padding:20px 20px 20px 20px">
<div style="font:600 20px/1.3 ${FONT};color:#1d1d1f">${esc(subject)}</div>
${when ? `<div style="font:14px/1.5 ${FONT};color:#6e6e73;padding-top:4px">Joined ${esc(when)}</div>` : ""}
<div style="font:14px/1.5 ${FONT};color:#6e6e73">${esc(email)}</div>
</td></tr></table></td></tr>
<tr><td style="padding:0 28px 8px">
<p style="margin:0 0 16px;font:16px/1.5 ${FONT};color:#1d1d1f">Hello,</p>
${PARAS.map(p).join("\n")}
<p><a href="${esc(link)}">${action}</a></p><p><a href="${esc(leave)}">Leave the waitlist</a></p>
<p style="margin:0 0 24px;font:16px/1.5 ${FONT};color:#1d1d1f">edith</p>
</td></tr>
<tr><td style="padding:20px 28px 32px;border-top:1px solid #d2d2d7;font:12px/1.5 ${FONT};color:#86868b">${esc(FOOT)}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [subject, when ? `Joined ${when}` : "", email, "", "Hello,", "", ...PARAS.flatMap((t) => [t, ""]), action, link, "", "Leave the waitlist", leave, "", "edith", "", "--", FOOT]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");
  return { subject, html, text };
}
