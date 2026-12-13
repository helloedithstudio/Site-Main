export function clientIp(headers: Headers, vercel: boolean) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0].trim();
  return (vercel && headers.get("x-real-ip")?.trim()) || forwarded || "unknown";
}

export async function verifyChallenge(token: unknown, ip: string, hostname: string, secret: string, request = fetch) {
  if (!secret || typeof token !== "string" || !token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip !== "unknown") body.set("remoteip", ip);
  const response = await request("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST", body, signal: AbortSignal.timeout(6500), cache: "no-store",
  });
  if (!response.ok) throw new Error("Challenge service unavailable");
  const data = await response.json();
  return data.success === true && data.hostname === hostname && data.action === "waitlist";
}
