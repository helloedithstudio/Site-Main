import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import type { Run } from "./waitlist";

const DAY = 86_400_000;
export const MAIL_LIMIT = 300;
const budget = "wl:mail:24h";
const due = "wl:due";
const cleanup = "wl:cleanup";
const ready = "wl:verified";
const failed = "wl:failed";
const nonce = () => randomBytes(32).toString("hex");
export const SESSION = "edith_invitation";
export const SESSION_SECONDS = 2 * DAY / 1000;

type Stage = "pending" | "verified" | "invited" | "onboarding" | "active";
type Entry = {
  email: string;
  consentAt: number;
  source: string;
  stage: Stage;
  version: string;
  expires: number;
  verifiedAt?: number;
  invitedAt?: number;
  startedAt?: number;
  activatedAt?: number;
  identity?: string;
  session?: string;
  attempts: number;
  sentAt?: number;
  next?: number;
  failed?: boolean;
};
type Activated = Pick<Entry, "consentAt" | "verifiedAt" | "invitedAt" | "startedAt" | "activatedAt"> & { stage: "active" };
export type Letter = { email: string; joinedAt: number; link: string; leave: string; invite: boolean };
export type Deliver = (letter: Letter) => Promise<void>;

// Update the record and all work queues together. A stale worker cannot overwrite
// a verification, unsubscribe or another worker's delivery lease.
const commit = `
if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] then return 0 end
if ARGV[2] == '' then redis.call('DEL',KEYS[1])
else redis.call('SET',KEYS[1],ARGV[2]) end
if ARGV[7] ~= '' then redis.call('PEXPIREAT', KEYS[1], ARGV[7]) end
for i=2,5 do
  if ARGV[i+2] == '' then redis.call('ZREM',KEYS[i],ARGV[3])
  else redis.call('ZADD',KEYS[i],ARGV[i+2],ARGV[3]) end
end
return 1`;

export function pipeline(run: Run, secret: string, origin: string, clock = Date.now) {
  if (secret.length < 32) throw new Error("Missing WAITLIST_SECRET");
  const hash = (value: string) => createHmac("sha256", secret).update(value).digest("hex");
  const key = Buffer.from(hash("email encryption v1"), "hex");
  function encrypt(email: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    return Buffer.concat([iv, cipher.update(email), cipher.final(), cipher.getAuthTag()]).toString("base64url");
  }
  function decrypt(value: string) {
    const data = Buffer.from(value, "base64url");
    const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    cipher.setAuthTag(data.subarray(-16));
    return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString();
  }
  const idFor = (email: string) => hash("address/" + email.trim().toLowerCase());
  const read = async (id: string): Promise<Entry | null> => {
    const raw = await run("GET", "wl:" + id);
    return raw ? JSON.parse(String(raw)) : null;
  };
  const save = async (id: string, before: Entry | null, after: Entry | Activated | null) =>
    Number(await run("EVAL", commit, 5, "wl:" + id, due, ready, failed, cleanup,
      before ? JSON.stringify(before) : "", after ? JSON.stringify(after) : "", id,
      after && "next" in after ? after.next ?? "" : "", after?.stage === "verified" ? after.consentAt : "",
      after && "failed" in after && after.failed ? clock() : "",
      after?.stage === "pending" ? after.expires + 7 * DAY : "")) === 1;
  const ticket = (id: string, row: Entry, action: string) =>
    id + "." + hash([action, id, action === "leave" ? row.consentAt : row.version].join("/"));

  async function register(email: string, source: string) {
    const id = idFor(email);
    const row = await read(id);
    const now = clock();
    if (row && (row.stage !== "pending" || (row.expires > now && !row.failed) || now - row.consentAt < 600000)) return;
    const added = await save(id, row, {
      email: encrypt(email), source, consentAt: now, stage: "pending", version: nonce(),
      expires: now + DAY, attempts: 0, next: now,
    });
    if (added) return id;
  }

  async function redeem(action: string, token: string) {
    if (!["verify", "invite", "leave"].includes(action) || !/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(token)) return;
    const id = token.slice(0, 64);
    const row = await read(id);
    if (!row || row.stage === "active" || ticket(id, row, action) !== token) return;
    if (action === "leave") return await save(id, row, null) ? { ok: true } : undefined;
    const now = clock();
    if (row.expires <= now) return;
    const next = { ...row, next: undefined, failed: undefined };
    if (action === "verify" && row.stage === "pending") {
      if (await save(id, row, { ...next, stage: "verified", verifiedAt: now })) return { ok: true };
    }
    if (action === "invite" && row.stage === "invited") {
      const session = id + "." + nonce();
      if (await save(id, row, { ...next, stage: "onboarding", startedAt: now, session: hash(session), expires: now + SESSION_SECONDS * 1000 }))
        return { ok: true, session };
    }
  }

  async function sessionFor(value: string) {
    if (!/^[a-f0-9]{64}\.[a-f0-9]{64}$/.test(value)) return;
    const id = value.slice(0, 64);
    const row = await read(id);
    if (row?.stage === "onboarding" && row.expires > clock() && row.session === hash(value)) return { id, row };
  }

  // Lock the invitation to the first validated pair before any role is granted.
  async function bind(value: string, discord: string, github: string, complete = false) {
    const current = await sessionFor(value);
    if (!current) return false;
    const { id, row } = current;
    const identity = hash("member/" + discord + "/" + github);
    if (row.identity && row.identity !== identity) return false;
    if (complete && row.identity !== identity) return false;
    return save(id, row, complete
      ? { stage: "active", consentAt: row.consentAt, verifiedAt: row.verifiedAt,
          invitedAt: row.invitedAt, startedAt: row.startedAt, activatedAt: clock() }
      : { ...row, identity });
  }

  async function invite(id: string, reissue = false) {
    if (!/^[a-f0-9]{64}$/.test(id)) return false;
    const row = await read(id);
    if (!row || (reissue ? !["invited", "onboarding"].includes(row.stage) : row.stage !== "verified")) return false;
    const now = clock();
    return save(id, row, { ...row, stage: "invited", version: nonce(), invitedAt: now, expires: now + 7 * DAY,
      next: now, attempts: 0, failed: undefined, sentAt: undefined, session: undefined });
  }

  // Reserve before SMTP, including retries and manual sends. Counting failed
  // attempts protects the sender even after an ambiguous timeout.
  async function reserve(now: number) {
    return Number(await run("EVAL", `
      redis.call('ZREMRANGEBYSCORE',KEYS[1],'-inf',ARGV[1]-ARGV[2])
      if redis.call('ZCARD',KEYS[1]) >= tonumber(ARGV[3]) then
        return tonumber(redis.call('ZRANGE',KEYS[1],0,0,'WITHSCORES')[2]) + ARGV[2]
      end
      redis.call('ZADD',KEYS[1],ARGV[1],ARGV[4])
      redis.call('PEXPIRE',KEYS[1],ARGV[2])
      return 0`, 1, budget, now, DAY, MAIL_LIMIT, nonce()));
  }

  async function dispatch(id: string, deliver: Deliver, live = true) {
    const row = await read(id);
    const now = clock();
    if (!row || row.next == null || row.next > now) return "skip";
    const invite = row.stage === "invited";
    const lifetime = invite ? 7 * DAY : DAY;
    if (invite && !live) {
      await save(id, row, { ...row, next: now + 3600000 });
      return "paused";
    }
    if (row.attempts >= 5) {
      await save(id, row, { ...row, next: undefined, failed: true });
      return "expired";
    }
    const lease = { ...row, attempts: row.attempts + 1, next: now + 120000, expires: now + lifetime };
    if (!await save(id, row, lease)) return "skip";
    const availableAt = await reserve(now);
    if (availableAt) {
      await save(id, lease, { ...row, next: availableAt, expires: availableAt + lifetime });
      return "deferred";
    }
    const link = (action: string) => origin + "/waitlist#" + action + "=" + ticket(id, row, action);
    try {
      await deliver({ email: decrypt(row.email), joinedAt: row.consentAt, link: link(invite ? "invite" : "verify"), leave: link("leave"), invite });
    } catch {
      const failed = lease.attempts >= 5;
      await save(id, lease, { ...lease, failed, next: failed ? undefined : clock() + 60000 * 4 ** row.attempts });
      return "failed";
    }
    await save(id, lease, { ...lease, next: undefined, sentAt: clock() });
    return "sent";
  }

  // Redis TTL deletes the private payload. Reap empty queue entries even
  // when the record was already evicted, without touching a new signup.
  async function prune() {
    return run("EVAL", `
      local ids = redis.call('ZRANGEBYSCORE', KEYS[1], 0, ARGV[1], 'LIMIT', 0, 200)
      for _, id in ipairs(ids) do
        if redis.call('EXISTS','wl:' .. id) == 0 then
          for i=1,3 do redis.call('ZREM',KEYS[i],id) end
        end
      end
      return #ids`, 3, cleanup, due, failed, clock());
  }

  async function preview(count: number) {
    const ids = await run("ZRANGEBYSCORE", ready, 0, clock(), "LIMIT", 0, count) as string[];
    return Promise.all(ids.map(async id => {
      const row = await read(id);
      return { id: id.slice(0, 12), verifiedAt: row?.verifiedAt ? new Date(row.verifiedAt).toISOString() : null };
    }));
  }

  async function batch(launch: boolean, count: number, deliver: Deliver, live = true) {
    const ids = await run("ZRANGEBYSCORE", launch ? ready : due, 0, clock(), "LIMIT", 0, count) as string[];
    return Promise.all(ids.map(async id => {
      if (launch && !await invite(id)) return "skip";
      return dispatch(id, deliver, live);
    }));
  }
  async function counts() {
    const [verified, queued, errors, used] = await Promise.all([
      run("ZCARD", ready), run("ZCARD", due), run("ZCARD", failed),
      run("ZCOUNT", budget, clock() - DAY + 1, "+inf"),
    ]);
    return { verified: Number(verified), queued: Number(queued), failed: Number(errors), available: Math.max(0, MAIL_LIMIT - Number(used)) };
  }

  return { preview, counts, prune, register, redeem, sessionFor, bind, invite, dispatch, batch, idFor };
}
