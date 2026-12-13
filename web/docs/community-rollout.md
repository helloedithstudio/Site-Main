# Edith Community rollout

Ship email collection first. Keep membership closed until a complete onboarding rehearsal passes. The waitlist, invitation and onboarding states describe progress. Catalyst and Maintainer are the only community roles.

## 1. Prepare the waitlist

Use the Vercel project serving `edith-plum.vercel.app` from `helloedithstudio/Site-Main`, with `web` as its root. Check existing production settings before changing anything. Keep production data and credentials out of previews.

| Vercel production variable | Value or source |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://edith-plum.vercel.app` |
| `NEXT_PUBLIC_JOIN_LIVE` | `false` closes new onboarding and redirects /join |
| `NEXT_PUBLIC_INVITE_ONLY` | `true` prepares a restricted pilot when joining opens |
| `ONBOARDING_DRY_RUN` | `true` prevents the existing Discord sweep from removing people during rollout |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | HTTPS REST URL and writable token from [Upstash](https://upstash.com/docs/redis/features/restapi). Preserve existing member records. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Register the deployment hostname in Cloudflare Turnstile. Use a separate preview widget. |
| `WAITLIST_MAIL_ENABLED` | Start with `false`. After Kevin approves the copy, enable in preview for a controlled mailbox test. Enable production separately after acceptance. |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Dedicated Community sender and [Google app password](https://support.google.com/accounts/answer/185833). Enable two-step verification first. |
| `WAITLIST_SECRET` | New, private random key. Generate once with the command below and store a secure backup. |
| `CRON_SECRET` | Same secret as the existing GitHub Actions secret, at least 24 characters. Coordinate any replacement across all schedules. |

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

In the Community repository under Settings → Secrets and variables → Actions, set `WAITLIST_RETRY_URL` to `https://edith-plum.vercel.app/api/waitlist/retry`. Leave `SWEEP_URL` unchanged. Use the [operator guide](waitlist.md) for the 15-minute QStash schedule. The retry worker handles approved queued mail only. Monitor the waitlist job separately from the Discord sweep. Neither a successful workflow nor SMTP acceptance proves inbox delivery.

## 2. Release in order

1. Test the pipeline preview with separate credentials and a controlled inbox. Keep preview email links on the preview origin. Check for old entries in the legacy Redis hash before switching. They require separate verification.
2. Merge Community #11 into #10's branch. Confirm #10 includes the pipeline changes, then merge #10 into main and check the production deployment.
3. Confirm /waitlist loads, /join redirects there and the verification link opens the production domain. Submit twice with different letter casing. Expect one verification email. Check the confirmed state and reject link reuse.
4. With a second test address, leave through the email link. Confirm the entry is absent from launch selection. Check the retry job's first scheduled execution and queue counts using the [operator guide](waitlist.md).
5. Only then merge the Studio pass change. Test the deployed Studio → waitlist journey on a phone. Keep Explore Edith linked to the community homepage.

If delivery fails, pause outreach and retain the Redis database and key. Check queued and failed counts before resending anything. If the route breaks, keep Studio on its previous release or revert its link. Rolling back Community to its previous open /join flow can reopen registration.

## 3. Rehearse an invitation cohort

Follow [Discord and GitHub setup](onboarding-setup.md). Register the exact callbacks on the canonical host.

- Discord uses `/api/join/callback`.
- GitHub uses `/api/join/github/callback`.

Configure the bot, server, restricted pending permissions, Catalyst role, private form channel, both OAuth clients and separate signing and identity secrets. Keep `JOIN_REQUIRE_GITHUB=true`. Verify pending accounts cannot see member-only channels. Keep the removal sweep in dry run. Test cancellation, expired links, a mismatched account, a returning Catalyst and declined public listing.

Set both public join flags to true and rebuild. Rehearse the manual send in an isolated queue containing only test addresses. The production command selects the oldest verified person, so it cannot be used to pick a test recipient. Start the first real batch only with explicit approval.

The invitation opens a two-day browser session. Join Discord first, then sign in with Discord and GitHub in the original browser. The form collects interests, profile details, rules acceptance and a separate listing choice. The Discord deadline runs from server entry. Check the role and private record after submit. Existing Catalysts editing profiles should keep their role.

## 4. Review the Catalyst experience

![Welcome](onboarding-welcome.jpg)

| Choose a first conversation | Review listing and rules | Copy a personal introduction |
| --- | --- | --- |
| ![Goal](onboarding-goal.jpg) | ![Review](onboarding-review.jpg) | ![Introduction](onboarding-intro.jpg) |

These previews use a synthetic profile and simulated submission. Test a real provider round trip before releasing. Refreshing the same tab during a valid session restores the current step and fields. Both checkboxes reset. The optional goal stays in the tab and the introduction is only copied on request. The existing private Discord submission still runs after confirmation.

While signup is closed, both new member onboarding and existing profile editing are paused. Closed and invitation-only deployments force the Discord sweep into dry run.

## 5. Build the next community experiences

These are planned features beyond the current pipeline.

| Stage | Experience and completion check |
| --- | --- |
| Welcome | Rehearse the mobile return from Discord and GitHub with pilot members. |
| Profile | Gather feedback on the new profile steps, suggested conversation and optional listing. Add mentoring preferences only when matching is available. Keep consent explicit after resume. |
| First session | Recommend a relevant channel and one action such as introducing a project, reviewing a build or asking for help. Link to a personal dashboard. |
| Collaboration | Offer project matching, mentoring and feedback. Keep contribution history private by default and give members a correction path. |
| Progression | Recognise reviews, documentation, mentoring and shipped work. Restrict promotions to the owner or authorised bot. Log reasons, prevent self-promotion and provide an appeal path before enabling automatic upgrades. |
| Studio | Offer a separate opt-in, portfolio review and permission for public attribution. Community membership grants no automatic Studio listing. |

Track aggregate counts from signup through verification, invitations, completed onboarding and first contribution. Add reconciliation for partial Discord and database writes, bounce handling and a retention policy before scaling. Only open direct registration after reviewing pilot drop-offs and confirming the bot can safely distinguish eligible members.
