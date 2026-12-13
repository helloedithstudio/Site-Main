// Sends the waitlist confirmation from the edith Gmail over Gmail's SMTP, using an app password set in Vercel
// (GMAIL_USER, GMAIL_APP_PASSWORD). Server only.

import { mailReady } from "./waitlistOps";
import nodemailer from "nodemailer";
import { waitlistEmail } from "./waitlistEmail";
import type { Letter } from "./waitlistPipeline";

export async function sendLetter(letter: Letter, env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const user = env.GMAIL_USER?.trim();
  const pass = env.GMAIL_APP_PASSWORD?.replace(/\s+/g, ""); // Google shows app passwords in groups of four
  if (!mailReady(env) || !user || !pass) throw new Error("Mail unavailable");
  const { subject, html, text } = waitlistEmail({ ...letter, joinedAt: new Date(letter.joinedAt).toISOString() });
  await nodemailer
    .createTransport({ host: "smtp.gmail.com", port: 465, secure: true, connectionTimeout: 8000, socketTimeout: 12000, greetingTimeout: 8000, auth: { user, pass } })
    .sendMail({ from: { name: "edith", address: user }, to: { name: "", address: letter.email }, replyTo: user, subject, html, text });
}
