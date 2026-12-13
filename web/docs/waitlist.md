# Edith waitlist and Catalyst onboarding

## Configure the environment

Use separate Redis databases, secrets, Discord test servers and mail accounts for preview and production. Set the Upstash REST credentials, `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `CRON_SECRET` and an independent `WAITLIST_SECRET` with at least 32 random bytes. Keep that last key stable and backed up. It protects address lookups, encrypted email and signed links.

Set up both OAuth providers and the Discord bot per [onboarding setup](onboarding-setup.md). Keep `JOIN_REQUIRE_GITHUB=true`. The browser flow requires both accounts. Keep the Discord removal sweep in dry run during invitation trials so people without invitations are safe.

## Choose a registration mode

Rebuild after changing either public flag.

| NEXT_PUBLIC_JOIN_LIVE | NEXT_PUBLIC_INVITE_ONLY | New visitors |
| --- | --- | --- |
| false | either | Sign up and verify. Joining is closed. |
| true | true | Sign up and wait for an invitation. Existing Catalysts can still edit profiles. |
| true | false | Join directly. Waitlist collection closes. |

Verification links expire in 24 hours. Resubmitting after expiry requests a fresh one. The email address is encrypted in a `wl:` record. The original branch's legacy `waitlist` hash stays untouched. Check it before rollout and separately obtain verification from any legacy addresses. The launch tool only selects verified records.

## Test and operate

Run `npm ci`, `npm run test:pipeline` and `npm run build` from `web/`. For the commands below, load the intended environment into the shell first. The CLI does not automatically load Vercel secrets.

1. Run `npx tsx scripts/waitlist-launch.ts` for aggregate queue counts and a masked preview of the oldest verified signup. This sends nothing.
2. Test with a controlled mailbox on a separate preview deployment. Verify the email and confirm Discord membership, both OAuth callbacks and the final role change.
3. With explicit launch approval, run `npx tsx scripts/waitlist-launch.ts --send 1` for the oldest verified signup. Review the result before sending more. Each run accepts up to ten recipients.
4. To replace a lost invitation, set `WAITLIST_LOOKUP` privately to the address and use `--lookup` to obtain the record ID. Use `--reissue ID` after verifying the request. This revokes the previous link and browser session.

The GitHub backup job needs repository secrets `WAITLIST_RETRY_URL` (the full HTTPS URL ending in `/api/waitlist/retry`) and `CRON_SECRET`. It processes up to five queued messages per run, with five attempts per message. It cannot initiate a launch batch. A crash between SMTP acceptance and saving the result can cause a repeat delivery. Check failed counts after each batch.

## Member journey

Invitation links expire in seven days. Clicking **Begin onboarding** consumes the link and creates a two-day browser session. Use the same browser and host throughout. Automatic removals are disabled in invite-only mode. A tab can restore profile fields after signing in again until the form expires. Consent must be given again.

Members can opt out from either email before activation. The final form checks server membership, account pairing and community rules before assigning Catalyst. Public directory listing is optional. If Discord succeeds but the final Redis write fails, reconcile the role and member record before reissuing access.

[Desktop preview](waitlist-desktop.jpg) · [Mobile preview](waitlist-mobile.jpg)

## Delivery controls

Use the [environment checklist](community-rollout.md) before deploying. A production signup needs valid Turnstile credentials for the site hostname, Redis, the backed-up waitlist secret and an approved Community sender with `WAITLIST_MAIL_ENABLED=true`. Pause delivery by setting that flag to false and redeploying. The original email drafts are in [waitlistEmail.ts](../lib/waitlistEmail.ts). Do not enable campaigns without approval.

- Run `npx tsx scripts/waitlist-launch.ts --legacy-count` against the intended database before rollout. This reads only the old hash count. If it is nonzero, stop and ask Kevin about re-verification or deletion. Never log addresses.
- Run `npx tsx scripts/waitlist-schedule.ts` to preview the destination and cadence. Set `QSTASH_TOKEN` only in a trusted local shell with `CRON_SECRET` and the deployed site URL. Run again with `--apply` to create or update the [QStash schedule](https://upstash.com/docs/qstash/features/schedules). Verify one schedule and a successful delivery. The forwarded bearer credential authorises retries only. Reapply after a cron secret change.
- Inspect `GET /api/waitlist/status` privately using a bearer token from `CRON_SECRET`. Confirm the deployed mode, readiness flags and verified, queued, failed and available counts. These checks describe configuration. Verify actual delivery with a test mailbox.
- `POST /api/waitlist/retry` returns 503 when paused or when delivery attempts fail, expire or leave unresolved failures. Check the failed count daily during launch week. Enable Actions failure notifications. If a verification permanently fails, fix the sender and have the person resubmit after the cooldown. For invitations, verify the request and reissue by ID.
- The shared budget counts 300 attempts per rolling day including retries. Deferred sends retain their place in the queue and get a fresh link lifetime on dispatch. Scheduled cleanup removes expired queue references. Activation erases the encrypted address from the signup.
- Launch and replacement commands check HTTPS deployment status and match the environment fingerprint before changing records. The deployed build must be live and invite-only with both providers configured. Resolve failed deliveries before starting new batches. After pilot approval send 1, then 5, then 10, reviewing completion between batches.

## Staging acceptance

Kevin approved the Legion invitation and confirmation wording for staging only. Keep delivery disabled outside the controlled test until separately authorised. Never use the Studio outreach mailbox.

| Check | Local evidence | Before release |
| --- | --- | --- |
| Signup, bot rejection, duplicates, unsubscribe and IP limits | Isolated tests and emulator | Verify hosted widget and mailbox, including mobile and keyboard |
| Delivery failures, retries and cleanup | Simulated failure, TTL, queue pruning and concurrency checks | Force a test sender failure, inspect the failed job, restore it, confirm recovery and verify scheduled cleanup |
| Invite and activate | Browser with synthetic accounts, real app callbacks and emulated storage | Use one verified test address and a private Discord test server, confirm the role and directory choice |
| Replay, reissue and closed gate | Browser and regression tests | Confirm old links fail and profile access stays paused when joining closes |
| Operational status | Authorised and unauthorised local requests | Check deployed flags, QStash delivery, GitHub backup and alert routing |

A green local suite does not confirm provider setup. Keep the Studio waitlist link in draft until the public URL can complete signup, verification and removal.
