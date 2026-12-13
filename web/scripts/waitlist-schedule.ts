import { retryKey } from "../lib/waitlistOps";

async function schedule() {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site?.startsWith("https://") || new URL(site).origin !== site) throw Error();
  const destination = site + "/api/waitlist/retry";
  const cron = "*/15 * * * *";
  const id = "edith-waitlist-" + new URL(site).hostname.replaceAll(".", "-");
  if (process.argv[2] !== "--apply") {
    console.log("Dry run", { id, destination, cron });
    return;
  }
  const { CRON_SECRET, QSTASH_TOKEN } = process.env;
  if (!QSTASH_TOKEN || !CRON_SECRET || CRON_SECRET.length < 24) throw Error();
  const response = await fetch("https://qstash.upstash.io/v2/schedules/" + destination, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: "Bearer " + QSTASH_TOKEN,
      "Upstash-Forward-Authorization": "Bearer " + retryKey(CRON_SECRET),
      "Upstash-Schedule-Id": id, "Upstash-Cron": cron, "Upstash-Retries": "0",
    },
  });
  if (!response.ok) throw Error();
  console.log("Schedule saved", id);
}

schedule().catch(() => {
  console.error("Schedule unavailable. Check the canonical HTTPS origin and QStash configuration.");
  process.exitCode = 1;
});
