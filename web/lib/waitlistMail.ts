// Sends the waitlist confirmation from the edith Gmail over Gmail's SMTP, using an app password set in Vercel
// (GMAIL_USER, GMAIL_APP_PASSWORD). Server only.

import nodemailer from "nodemailer";
import { waitlistEmail } from "./waitlistEmail";

/** True when the email was handed to Gmail; false when the Gmail settings are missing. Throws on a send error. */
export async function sendWaitlistConfirmation(to: string, at: Date, env: NodeJS.ProcessEnv = process.env): Promise<boolean> {
  const user = env.GMAIL_USER?.trim();
  const pass = env.GMAIL_APP_PASSWORD?.replace(/\s+/g, ""); // Google shows app passwords in groups of four
  if (!user || !pass) {
    console.warn("waitlist: GMAIL_USER or GMAIL_APP_PASSWORD is not set, so no confirmation was sent");
    return false;
  }
  const { subject, html, text } = waitlistEmail({ email: to, joinedAt: at.toISOString() });
  await nodemailer
    .createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass } })
    .sendMail({ from: { name: "edith", address: user }, to, replyTo: user, subject, html, text });
  return true;
}
