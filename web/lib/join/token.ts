// Signed tokens use a per-browser key supplied by the route handlers.

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type Purpose = "state" | "link" | "form";
export type TokenPayload = {
  p: Purpose;
  /** Discord user id. Empty for "state". */
  u: string;
  /** Discord username, shown on the form. */
  n: string;
  /** Display name, if the person has one. */
  d: string;
  /** When they joined the server (ISO), so the form can show the deadline. */
  j: string;
  /** Expiry, epoch ms. */
  e: number;
  /** Random value, so two tokens are never identical. */
  r: string;
  /** The GitHub account the person proved they own (id, username, name, created), once they have signed in with GitHub. */
  gh?: { i: string; l: string; n: string; c: string };
  /** Profile mode: the person already has the Catalyst role, so the form only sets up their Legion profile. This only
   *  changes what the page shows; what the server does is decided from their Discord roles at submit time. */
  pm?: boolean;
};

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const mac = (secret: string, body: string) => createHmac("sha256", secret).update(body).digest();

export function signToken(secret: string, payload: Omit<TokenPayload, "r"> & { r?: string }): string {
  const full: TokenPayload = { ...payload, r: payload.r ?? randomBytes(16).toString("base64url") };
  const body = b64(JSON.stringify(full));
  return `${body}.${b64(mac(secret, body))}`;
}

/** Returns the payload if the signature is right, the purpose matches and it has not expired; otherwise null. */
export function verifyToken(secret: string, token: unknown, purpose: Purpose, now = Date.now()): TokenPayload | null {
  if (typeof token !== "string" || token.length > 2000) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = mac(secret, body);
  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
    if (p.p !== purpose || typeof p.e !== "number" || p.e < now) return null;
    return p;
  } catch {
    return null;
  }
}

// A second sign-in replaces the cookie for every tab. Never submit an earlier
// tab's profile under the new account.
export function matchesFormSession(secret: string, token: unknown, session: unknown, now = Date.now()) {
  const claims = verifyToken(secret, token, "form", now);
  return !!claims?.gh && typeof session === "string" && claims.r === session;
}
