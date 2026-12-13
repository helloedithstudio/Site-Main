import { joinConfig } from "../lib/join/config";
import { waitlistRun, configuredPipeline } from "../lib/waitlist";
import { sendLetter } from "../lib/waitlistMail";

async function main() {
  const run = waitlistRun();
  const service = configuredPipeline();
  if (!run || !service) throw new Error("Configure Redis and WAITLIST_SECRET first.");
  const [, , command, argument] = process.argv;
  console.log({ verified: await run("ZCARD", "wl:verified"), queued: await run("ZCARD", "wl:due"), failed: await run("ZCARD", "wl:failed") });
  if (!command) return;
  if (command === "--lookup" && process.env.WAITLIST_LOOKUP) {
    console.log(service.idFor(process.env.WAITLIST_LOOKUP));
    return;
  }
  const config = joinConfig();
  if (!config.ok || !config.cfg.requireGithub || process.env.NEXT_PUBLIC_JOIN_LIVE !== "true" ||
      !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") || !process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD)
    throw new Error("Check the public site URL, onboarding, both OAuth providers and Gmail before sending.");
  if (command === "--reissue" && argument && await service.invite(argument, true)) {
    console.log(await service.dispatch(argument, sendLetter));
    return;
  }
  const count = Number(argument);
  if (command !== "--send" || !Number.isInteger(count) || count < 1 || count > 10)
    throw new Error("Use --send 1 through --send 10, or --reissue with an existing invitation ID.");
  console.log(await service.batch(true, count, sendLetter));
}

main().catch(() => { console.error("Waitlist operation failed. Check configuration, command and queue status."); process.exitCode = 1; });
