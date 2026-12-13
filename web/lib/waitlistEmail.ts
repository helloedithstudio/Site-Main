// Keep the wordmark and actions readable even when mail clients block remote images.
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
<tr><td style="padding:32px 20px 22px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="font:500 34px/1.2 ${FONT};letter-spacing:-2px;color:#171719">edith<span style="color:#d64136">.</span></td>
<td align="right" style="font:400 24px/1.2 ${FONT};color:#68686e">${invite ? "Legion" : "Waitlist"}</td>
</tr></table></td></tr>
<tr><td bgcolor="#f5f5f7" style="padding:24px 20px;background:#f5f5f7">
<h1 style="margin:0;font:600 21px/1.25 ${FONT};color:#1d1d1f">${esc(subject)}</h1>
${when ? `<div style="font:14px/1.5 ${FONT};color:#606065;padding-top:8px">Joined ${esc(when)}</div>` : ""}
<div dir="ltr" style="font:14px/1.5 ${FONT};color:#606065;word-break:break-all">${esc(email)}</div>
</td></tr>
<tr><td style="padding:26px 20px 8px">
${p("Hello,")}
${p(PARAS[0])}
${invite ? p(PARAS[1]) : ""}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0"><tr>
<td bgcolor="#0066cc" style="background:#0066cc;border-radius:7px">
<a href="${esc(link)}" style="display:inline-block;padding:12px 21px;font:500 16px/20px ${FONT};color:#ffffff;text-decoration:none">${action}</a>
</td></tr></table>
${invite ? "" : p(PARAS[1])}
${p("edith")}
</td></tr>
<tr><td style="padding:18px 20px 32px;border-top:1px solid #d2d2d7;font:13px/1.6 ${FONT};color:#626266">
${esc(FOOT)}<br>
<a href="${esc(leave)}" style="display:inline-block;padding:8px 0;color:#505056;text-decoration:underline">Leave the waitlist</a>
</td></tr>
</table></td></tr></table></body></html>`;
  const text = [subject, when ? `Joined ${when}` : "", email, "", "Hello,", "", ...PARAS.flatMap((t) => [t, ""]), action, link, "", "Leave the waitlist", leave, "", "edith", "", "--", FOOT]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");
  return { subject, html, text };
}
