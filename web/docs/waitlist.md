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

1. Run `npx tsx scripts/waitlist-launch.ts` for aggregate queue counts. This sends nothing.
2. Test with a controlled mailbox on a separate preview deployment. Verify the email and confirm Discord membership, both OAuth callbacks and the final role change.
3. With explicit launch approval, run `npx tsx scripts/waitlist-launch.ts --send 1` for the oldest verified signup. Review the result before sending more. Each run accepts up to ten recipients.
4. To replace a lost invitation, set `WAITLIST_LOOKUP` privately to the address and use `--lookup` to obtain the record ID. Use `--reissue ID` after verifying the request. This revokes the previous link and browser session.

The retry job needs repository secrets `WAITLIST_RETRY_URL` (the full HTTPS URL ending in `/api/waitlist/retry`) and `CRON_SECRET`. It processes up to five queued messages per run, with five attempts per message. It cannot initiate a launch batch. A crash between SMTP acceptance and saving the result can cause a repeat delivery. Check failed counts after each batch.

## Member journey

Invitation links expire in seven days. Clicking **Begin onboarding** consumes the link and creates a two-day browser session. Use the same browser and host throughout. The Discord deadline starts when the person joins the server. A tab can restore profile fields after signing in again until the form expires. Consent must be given again.

Members can opt out from either email before activation. The final form checks server membership, account pairing and community rules before assigning Catalyst. Public directory listing is optional. If Discord succeeds but the final Redis write fails, reconcile the role and member record before reissuing access.

[Desktop preview](waitlist-desktop.jpg) · [Mobile preview](waitlist-mobile.jpg)
