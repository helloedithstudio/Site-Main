import { configuredPipeline, waitlistRun } from "../lib/waitlist";
import { sendLetter } from "../lib/waitlistMail";
import { checkLaunch } from "../lib/waitlistOps";

async function main() {
  const run = waitlistRun();
  if (!run) throw Error("Redis configuration missing");
  const [, , command = "--preview", argument, extra] = process.argv;
  if (extra) throw Error("Unexpected arguments");
  if (command === "--legacy-count") {
    console.log({ legacyRecords: Number(await run("HLEN", "waitlist")) });
    return;
  }

  const service = configuredPipeline();
  if (!service) throw Error("Missing waitlist configuration");
  console.log(await service.counts());
  if (command === "--lookup" && process.env.WAITLIST_LOOKUP) {
    console.log(service.idFor(process.env.WAITLIST_LOOKUP));
    return;
  }
  if (command === "--reissue" && /^[a-f0-9]{64}$/.test(argument ?? "")) {
    await checkLaunch(process.env, fetch, true);
    if (!await service.invite(argument, true)) throw Error("No invitation to replace");
    const result = await service.dispatch(argument, sendLetter);
    console.log(result);
    if (result !== "sent") process.exitCode = 1;
    return;
  }
  const count = Number(argument ?? (command === "--preview" ? 1 : 0));
  if (!Number.isInteger(count) || count < 1 || count > 10) throw Error("Choose 1 to 10");
  if (command === "--preview") {
    console.log("Dry run. Masked IDs in signup order", await service.preview(count));
    return;
  }
  if (command !== "--send") throw Error("Unknown command");
  await checkLaunch();
  const results = await service.batch(true, count, sendLetter);
  console.log(results);
  if (results.some(r => r !== "sent")) process.exitCode = 1;
}

main().catch(() => {
  console.error("Stopped. Check command, environment, deployed status and queue counts before retrying.");
  process.exitCode = 1;
});
