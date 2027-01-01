# Prototype: deployment for the test group

> Plan to take the prototype (branch `feat/prototype`) to a hosted test version for Kübra and a
> small test group from her gym, via TestFlight (iOS) and a Google Play testing track (Android).
> Decision by Kübra on 2026-12-15: test-group deployment first, no public store launch. This
> supersedes D25 ("nothing hosted until M5", [architecture §5](../../architecture.md#5-deployment))
> **for the test group only**. Written by the software-architect on 2026-12-15; prices and store
> rules checked that day (sources at the end). Team work runs as fast prototype work outside clan.

**Status 2026-12-20:** Apple Developer access granted (2.1 account part done), team start approved. T1, T2, T3, T4,
T5, T6, T9, T10 are done (committed on `feat/prototype`). Open: T7, T8, T11 (nice-to-have) and the placeholders
(domain, app ID, gyms, privacy page data).

**Status 2026-12-23:** T7 and T8 are implemented (`infra/scripts/`, runbook in [infra/README.md](../../../infra/README.md)),
validated locally only (shellcheck, `compose config`, smoke run behind a throwaway Caddy, backup and restore check); not yet run
on the server.

**Status 2026-12-24:** server deployed on 2026-12-23 (health check OK); first iOS build uploaded to App Store Connect on 2026-12-24.
**Decision 2026-12-24 (Kübra):** iOS test group via TestFlight **external testing with a public link** (friends forward it).
This replaces the earlier rule "testers by email only, no public link, only people Kübra knows" (section 4 step 7 and section 6).
Limits: tester limit on the link (recommended: 100) and the link can be disabled in App Store Connect at any time.
Consequence: there is no report or block feature yet, so strangers can reach the app; the measure is the tester limit, disabling
the link if needed, and removing a user by hand with `ops:delete-user` (T10). Privacy page filled with the operator data on the
same day (netcup, Brevo, TestFlight, retention 7 days for backups and proxy access logs).
**Decision 2026-12-23 (Kübra):** server is her existing netcup VPS (instead of Hetzner CPX12; no cloud firewall, no
automatic backups), `DOMAIN=gymbro.korkmaz-apps.de`, API at `api.gymbro.korkmaz-apps.de`, mail sender domain
`korkmaz-apps.de`. The server already runs a shared Caddy (compose project `proxy`) for several projects, and the SSH user
`kuebra` has no root or sudo. This changes T5, T7 and T8 (details in `infra/README.md`):
- **T5:** no own Caddy and no published ports. The API joins the external Docker network `proxy` (alias `gymbro-api`), the
  site config `infra/proxy/site.caddy` is published with `/opt/proxy/bin/publish-site gymbro <dir>`; the `Caddyfile` is gone.
- **T7:** everything runs as `kuebra` in `~/apps/gymbro`; no Docker install, no ufw change, no SSH or OS hardening. Target is
  the SSH alias `netcup`.
- **T8:** no systemd timer (needs root). A `backup` container in the compose project runs the dump daily at 03:30 UTC into
  `~/apps/gymbro/backups`; copies must still be pulled off the server by hand.
- Preconditions for Kübra: DNS `A` records, removing the netcup "Mail Block" (SMTP), real gyms in the seed file.

**Decision 2026-12-20 (Kübra):** the display name for the test group is the working title "GymBro". The final public
name is open and can change later (store name and display name change with the next build). Exact spelling (GymBro vs
GymBros) is not confirmed yet; this document and the code still use "GymBros" in places.

Fixed by Kübra: Hetzner CPX12 Helsinki, Docker Compose with Caddy + API + PostgreSQL 18; Brevo free
plan with an own `.de` domain; EAS Build free plan + TestFlight + Play testing track; at most
20 EUR/month gross; no libraries beyond the [stack ADR](../decisions/2026-12-09-tech-stack.md);
accessibility is not a requirement.

## 1. Gap list (checked against the code on 2026-12-15)

| # | Gap | Finding in the code | Test group |
|---|---|---|---|
| G1 | SMTP mail | Only `FileOutboxMailer` exists (`apps/api/src/common/mail/mail.module.ts` binds it unconditionally). No `MAIL_TRANSPORT`, no `SMTP_URL` in `src/config/environment.ts`. The [mail ADR](../decisions/2026-12-11-mail-port-and-local-outbox.md) already plans `MAIL_TRANSPORT=file\|smtp` and "refuse `file` in production". | **must** |
| G2 | Docker image does not run | `apps/api/Dockerfile` runtime stage copies `node_modules` but not `packages/shared`. `node_modules/@gymbro/shared` is a workspace symlink to `../../packages/shared`, and the API imports values from it at runtime (e.g. `SPORTS` in `common/validation/sport-discipline.ts`, `SPORT_IDS` in `modules/swipe/deck-filter.service.ts`). The container would fail on start. The image was never built since the scaffold commit. | **must** |
| G3 | Persistent media volume | `MEDIA_ROOT` defaults to `.media`, resolved against `/repo/apps/api` in the image. That folder is owned by root while the process runs as `node`, so uploads fail with `EACCES`; and nothing is mounted, so photos would vanish with the container. Compose has no media volume. | **must** |
| G4 | Production env and secrets | Compose passes only `NODE_ENV`, `PORT`, `DATABASE_URL` to the API; `JWT_SECRET` and `CODE_HMAC_SECRET` (required, ≥ 32 chars) are missing, so the API refuses to start. `MAIL_FROM` defaults to `no-reply@gymbros.local`. `infra/.env.example` lacks all of these. | **must** |
| G5 | HTTPS base URL in the app | `EXPO_PUBLIC_API_BASE_URL` is read in `apps/mobile/src/shared/config/api-config.ts`; release builds (`__DEV__ = false`) accept only `https`. It must be set to `https://api.<domain>` per EAS build profile. | **must** |
| G6 | CORS | `configure-app.ts` does not enable CORS. The native app sends no `Origin`, so no CORS is needed; browsers stay blocked. | no change |
| G7 | Demo seed in production | `npm run db:seed` (`database/seed/seed.ts`) seeds 3 demo gyms **and** 80 demo users with the shared password `Demo-Passwort-1`, plus demo posts. `demo:like-back` and `demo:refresh-posts` are in the image too. Nothing stops them under `NODE_ENV=production`. Real gyms are not seeded anywhere. | **must** (gym-only seed, demo scripts refuse production) |
| G8 | Migrations on deploy | The one-shot `migrate` service in `infra/docker-compose.prod.yml` runs `npm run db:migrate:deploy` before the API. Fine; it must also run the gym seed and be verified in the built image (Prisma 7 reads `prisma.config.ts`). | must (verify only) |
| G9 | Caddy routes | `infra/proxy/site.caddy` (formerly `infra/Caddyfile`) proxies only `/v1/*`. Images are served under `/v1/media/{id}` and `/v1/training-posts/{id}/image` (`modules/media/domain/photo.ts`), so they are covered. `/docs` is off in production (`main.ts`). Missing: a page for the privacy notice (needed by both stores, see 2.6). | must (privacy page) |
| G10 | Rate limits | No throttler in the prototype (`api.md` "Not in the prototype"). Public endpoints `POST /v1/accounts`, `/v1/accounts/email-verification[/code]`, `/v1/auth/sessions` are open on the internet: anyone can burn Brevo's 300 mails/day or load the 2 vCPUs with Argon2 hashes. `@nestjs/throttler` is approved in the ADR. Behind Caddy the API also needs `trust proxy` to see the client IP. | **must** |
| G11 | Backup | Nothing exists. Minimum: Hetzner Backups (daily, 7 slots; covers database volume and photos) plus a nightly `pg_dump` for a consistent database copy. | **must** (restore test: nice-to-have) |
| G12 | Firewall and server hardening | Nothing exists. Docker-published ports bypass `ufw`, so use the Hetzner Cloud Firewall (inbound 22, 80, 443 TCP, 443 UDP). SSH keys only, automatic security updates. | **must** |
| G13 | Release path | `infra/` assumes a GitLab registry, but the repo remote is GitHub and no registry exists. Simplest: build the image on the Mac for `linux/amd64`, `docker save \| ssh … docker load`, `docker compose up -d`. | **must** (script) |
| G14 | EAS config | No `eas.json`. `app.json`: no `ios.bundleIdentifier`, no `android.package`, no `owner`/`extra.eas.projectId`, version `0.0.0`, no `icon` / adaptive icon (only `assets/logo.jpeg` as splash), no export-compliance flag. | **must** |
| G15 | Expo Go vs real build | Testers cannot use Expo Go (needs the dev server). They get a store build (`distribution: store`) via TestFlight / Play. `expo-dev-client` is not needed for this. Expo Go stays for local development. | must (real build) |
| G16 | Push notifications | Not used: `expo-notifications` is not installed; chat is polled every 3 s. Testers only see new matches and messages when the app is open. | not needed |
| G17 | Dev-only endpoints and scripts | No dev-only HTTP endpoints found (all controllers are product endpoints; `/docs` is off in production). Dev-only: the demo seed and the two `demo:*` scripts (G7), the file outbox (G1). | covered by G1, G7 |
| G18 | Missing product features | Not built: password reset, account deletion, report/block/moderation, legal texts (terms version is `2026-12-draft`). See risks (section 6). | must: manual workaround (delete script, privacy notice); features: not for the test group |
| G19 | Docker log size | The default `json-file` log driver has no size cap; the disk is 40 GB. | nice-to-have (one line per service) |
| G20 | Least-privilege DB role, disk alert, uptime check | Planned in `infra/README.md`, not built. | nice-to-have |

## 2. Tasks for Kübra (only what she must do herself, in order)

Start 2.1 and 2.2 first: identity checks have the longest lead time.

### 2.1 Apple Developer Program (individual)
- Needs an Apple Account with two-factor authentication, your **legal name** (shown as seller),
  your **own** credit card. Fee: **99 USD per membership year, charged in local currency**
  (the exact EUR price is shown during enrollment). If no confirmation arrives within 24 hours,
  contact Apple. ([Apple: program enrollment](https://developer.apple.com/help/account/membership/program-enrollment))
- After approval, in App Store Connect: create the app record (bundle ID from 4.1, name, SKU).
  The store name must be unique; if "GymBros" is taken use e.g. "GymBros Beta" (the home-screen
  name from `app.json` can stay "GymBros").

### 2.2 Google Play Console (personal account)
- **25 USD one-time.** Google may ask for a government ID and a credit card in your legal name; you
  must verify access to an Android device with the Play Console app before publishing.
  ([Google: registration](https://support.google.com/googleplay/android-developer/answer/6112435))
- **Closed-testing rule** for personal accounts created after 13 Nov 2023: before applying for
  **production** you need **at least 12 testers opted in to a closed test, continuously for the
  preceding 14 days**. ([Google: testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465))
  This does **not** block the test group itself; it only matters for a later public launch.
- Create the app, fill in the "App content" forms when Play asks for them (privacy policy URL,
  data safety, content rating, target audience 18+).

### 2.3 Domain and DNS
- **A domain is required even for the test group:** iOS App Transport Security needs HTTPS for the API (Caddy gets
  the Let's Encrypt certificate only for a domain), Brevo needs domain authentication for reliable delivery, and
  TestFlight external testing asks for a privacy policy URL.
- **Domain and server may come from different providers** (e.g. domain at INWX or Strato, server at Hetzner). Connect
  them with A-records for `@` and `api` plus Brevo's DNS records. Buying the domain at Hetzner works but has no real
  advantage.
- **Choose neutral values:** the domain and the bundle ID / package name are practically permanent and independent of
  the app name. Use a domain based on the owner's name and an ID like `de.<ownername>.gymbro`, so a later rename of the
  app does not touch either.
- Register one `.de` domain (about 5 EUR/year at common registrars, e.g.
  [INWX](https://www.inwx.de/en/de-domain); check the renewal price, not only the first year).
  Use the registrar's DNS.
- Records (values from Hetzner and Brevo):

| Name | Type | Value |
|---|---|---|
| `api` | A / AAAA | server IPv4 / IPv6 |
| `@` (apex) | A / AAAA | server IPv4 / IPv6 (privacy page) |
| `@` | TXT | `brevo-code:…` (from Brevo) |
| `brevo1._domainkey`, `brevo2._domainkey` | CNAME | DKIM values from Brevo |
| `_dmarc` | TXT | DMARC value Brevo suggests (e.g. `v=DMARC1; p=none; rua=mailto:<your address>`) |

### 2.2a Things that need neither name nor domain
App Store Connect agreements (Business), Google Play Console account (identity check can take days), Expo account,
Hetzner account and server (needs only the IP), Brevo account, gym list, tester emails (Apple IDs / Gmail), personal
data for the privacy page.

### 2.4 Hetzner account and server
- Create an account; create one server: **CPX12, location Helsinki (HEL1)**, 9.99 EUR net
  (**11.89 EUR gross**), IPv4 included; image Ubuntu 24.04 (or Hetzner's "Docker CE" app if offered).
  ([Hetzner regular performance](https://www.hetzner.com/cloud/regular-performance))
- At creation: tick **Backups** (20 % of the server price = 2.00 EUR net, **2.38 EUR gross**, 7 slots,
  [Hetzner billing FAQ](https://docs.hetzner.com/cloud/billing/faq/)); add **your own SSH public key**
  (`~/.ssh/id_ed25519.pub`); attach a **Cloud Firewall** with inbound TCP 22, 80, 443 and UDP 443 only.
- On 2026-12-15 the Hetzner page marked the plans "currently unavailable". If CPX12 cannot be
  ordered in HEL1: CX23 in HEL1 (5.99 EUR net, 4 GB RAM) or CPX12 in Nuremberg (11.99 EUR net);
  both stay within budget (section 5).
- Send the team only the **server IP** (not secret).

### 2.5 Brevo
- Free account. In "Senders, Domains": add the domain and **authenticate** it (Brevo code, DKIM,
  DMARC; Brevo can set the records automatically at some registrars; propagation up to 48 h).
  ([Brevo: authenticate your domain](https://help.brevo.com/hc/en-us/articles/12163873383186))
- Add the sender `no-reply@<domain>`.
- In "SMTP & API" create an **SMTP key**. Free plan: 300 mails/day, "Sent with Brevo" footer (accepted
  in the ADR). ([Brevo free SMTP](https://www.brevo.com/free-smtp-server/))
- Put the key on the server yourself (2.8). Never into chat, repo or tickets.

### 2.6 Privacy notice text
- Approve a short privacy notice that the team drafts (T6): who runs the test, which data
  (email, birth date, photos, chat), Hetzner Helsinki, Brevo, how to ask for deletion. Both stores
  need its URL. Not legal advice; your decision whether to have it checked.

### 2.7 Expo / EAS
- Create a free Expo account, then on your Mac: `npx eas-cli@latest login` (the agents run on your
  Mac and use this session; no token to hand over). Free plan: 15 iOS + 15 Android builds, low-priority
  queue, 45 min timeout, submit included, 0 EUR. ([Expo pricing](https://expo.dev/pricing))
- Run the **first iOS build yourself** in the terminal (`eas build -p ios --profile production`):
  EAS asks for your Apple login (2FA) once and stores the signing credentials on expo.dev.

### 2.8 Hand-over to the team, and secrets
| Item | How |
|---|---|
| Server IP, domain, bundle IDs, gym list (name, city, Wellpass yes/no) | in chat or the doc, not secret |
| SSH access | your own key on the server (2.4); agents run on your Mac. Any human helper sends you their **public** key; you add it. Never share a private key. |
| Database password, `JWT_SECRET`, `CODE_HMAC_SECRET` | generated **on the server** by the bootstrap script (T7); they never leave it |
| Brevo SMTP key | you run `ssh -t netcup apps/gymbro/scripts/set-secret.sh SMTP_KEY` (T7; reads the value hidden, writes `~/apps/gymbro/.env`, mode 600). If someone must receive it: a one-time, expiring share of your password manager, never chat |
| Apple signing | stays in EAS (2.7) |
| Google upload | first `.aab` uploaded by you in Play Console (download from the EAS build page); no service-account key needed for the test group |

## 3. Team tasks

Size: XS < 1 h, S ≈ half a day, M ≈ one day. "Kübra" in Depends = input from section 2.

| ID | Area | Task | Depends | Size |
|---|---|---|---|---|
| T1 | backend | **SMTP mailer.** `SmtpMailer` with nodemailer (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_KEY`; no URL, so the Brevo login needs no encoding); `MAIL_TRANSPORT=file\|smtp` in `environment.ts` and `.env.example`; `MailModule` picks the adapter; startup fails with `file` under `NODE_ENV=production` (mail ADR). Unit test for adapter choice and the production guard. Never log recipient or text. | – | S |
| T2 | backend | **Production seed.** `db:seed:gyms` upserts only gyms from a data file (`apps/api/src/database/seed/gyms.production.ts`, real gyms from Kübra; matched by name + city, no ids). `db:seed`, `demo:like-back`, `demo:refresh-posts` exit non-zero under `NODE_ENV=production`; so does `db:seed:gyms` while the placeholder entry is still in the file. Test for the guard. Done 2026-12-15. | data file: Kübra (2.8) | S |
| T3 | backend | **Rate limits.** `@nestjs/throttler` (approved, in-memory) per IP on the public account and session endpoints; `429` as RFC 9457 problem with `Retry-After`; `app.set("trust proxy", 1)` for Caddy. Integration test: 429 after the limit. | – | S |
| T4 | infra | **Dockerfile fix.** Copy `packages/shared/package.json` and `dist/` into the runtime stage; `mkdir -p /data/media && chown node:node`; build with `--platform linux/amd64`; smoke run with the local compose (health, migrate, photo upload). | – | S |
| T5 | infra | **Prod compose and env.** (netcup update 2026-12-23: no own Caddy, joins the shared `proxy` network, see status above.) API env `JWT_SECRET`, `CODE_HMAC_SECRET`, `MAIL_TRANSPORT=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_KEY`, `MAIL_FROM=GymBros <no-reply@<domain>>`, `MEDIA_ROOT=/data/media`; named volume `media` at `/data/media`; `migrate` runs `db:migrate:deploy` then `db:seed:gyms`; `pull_policy: never` with a local image tag; log rotation (`max-size: 10m`, `max-file: 3`); update `.env.example` and `infra/README.md` (no registry). | T1, T2, T4 | S |
| T6 | infra | **Caddy + privacy page.** Keep `api.<domain>` → `/v1/*`; apex `<domain>` serves static `infra/site/` (privacy notice in German, deletion contact). Draft the text for Kübra (2.6). | – | S |
| T7 | infra | **Server bootstrap and deploy scripts.** (netcup update 2026-12-23: runs as the SSH user in `~/apps/gymbro`, no root, publishes the site via the shared proxy's `publish-site`; no SSH hardening.) `infra/scripts/bootstrap.sh` (run once over SSH: SSH password login off, `unattended-upgrades`, Docker check, `/opt/gymbro`, generate DB password and app secrets into `.env` if missing, install `set-secret.sh`); `deploy.sh` on the Mac (build amd64 image tagged with the git SHA, `docker save \| ssh docker load`, copy compose/Caddyfile/site, `docker compose up -d`, wait for `https://api.<domain>/v1/health`). | T5, T6, server (2.4) | M |
| T8 | infra | **Backup.** (netcup update 2026-12-23: a `backup` container instead of cron or a systemd timer, no root.) Nightly cron `pg_dump -Fc` into `/opt/gymbro/backups`, keep 7, timed before the Hetzner backup window; one restore check into a throw-away `postgres:18` container with row counts. | T7 | S |
| T9 | frontend | **EAS and app config.** `eas.json` with profile `production` (`distribution: store`, `env.EXPO_PUBLIC_API_BASE_URL=https://api.<domain>`, `autoIncrement`, `cli.appVersionSource: remote`) and a `submit.production` profile; `app.json`: `ios.bundleIdentifier`, `android.package`, `version` `0.1.0`, `ios.config.usesNonExemptEncryption: false`, `icon` (1024 px PNG, no transparency) and Android `adaptiveIcon` made from `assets/logo.jpeg`; `eas init` writes `owner` and `projectId`. `eas-cli` via `npx`, not added to `package.json`. | Kübra: 2.7, bundle IDs, domain | S |
| T10 | backend | **Delete-user script** (nice-to-have, but needed once the first tester asks): `ops:delete-user -- <email>` removes the account, its rows and media files; refuses without `--confirm`. Covers GDPR deletion requests and "forgot password" (delete, register again). | T2 | S |
| T11 | frontend | Link to the privacy page and a feedback mail address on the profile screen (nice-to-have). | T6 | XS |

Not part of this plan: disk/uptime alerts, registry/CI (G20). The least-privilege DB role was small and is done in T5 (`infra/postgres-init`).

### API environment variables added by T1 and T3 (as passed by `infra/docker-compose.prod.yml`, T5)

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `MAIL_TRANSPORT` | no | `file` | `smtp` in production; `file` (local .eml outbox) makes the API refuse to start under `NODE_ENV=production` |
| `SMTP_HOST` | with `smtp` | - | Brevo: `smtp-relay.brevo.com` |
| `SMTP_PORT` | no | `587` | 587 = STARTTLS (enforced), 465 = implicit TLS |
| `SMTP_USER` | with `smtp` | - | Brevo SMTP login |
| `SMTP_KEY` | with `smtp` | - | Brevo SMTP key (secret) |
| `MAIL_FROM` | no | `GymBros <no-reply@gymbros.local>` | sender; set it to the own domain |
| `AUTH_RATE_LIMIT` | no | `10` | requests per IP and endpoint and window on register, verify, resend code, login, refresh |
| `AUTH_RATE_WINDOW_SECONDS` | no | `60` | length of that window |

Server `infra/.env` (T5; `infra/.env.example`): the compose file passes the variables above to `api` and `migrate`
(`MAIL_TRANSPORT` fixed to `smtp`, `MEDIA_ROOT` fixed to `/data/media`) and adds:

| Variable | Secret | Set by | Meaning |
|---|---|---|---|
| `DOMAIN` | no | hand | bare domain; `MAIL_FROM` defaults to `GymBros <no-reply@DOMAIN>` |
| `API_IMAGE` | no | `deploy.sh` | local image tag (git SHA), never pulled |
| `POSTGRES_USER`, `POSTGRES_DB` | no | bootstrap | database owner (migrations, seed) and name |
| `POSTGRES_PASSWORD` | yes | bootstrap | owner password |
| `APP_DB_USER` (default `gymbro_app`), `APP_DB_PASSWORD` | password: yes | bootstrap | restricted role of the API; compose builds `DATABASE_URL` for `api` and `migrate` from these, so values must be URL-safe (hex) |
| `JWT_SECRET`, `CODE_HMAC_SECRET` | yes | bootstrap | >= 32 characters, generated on the server |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_KEY` | `SMTP_KEY`: yes | hand (`set-secret.sh`) | Brevo; `SMTP_PORT`, `MAIL_FROM`, `AUTH_RATE_*` optional |

The API trusts exactly one proxy hop (`trust proxy` = 1): Caddy must be the only thing in front of it and
the API port must not be published to the internet, otherwise `X-Forwarded-For` can be forged.

### Operator scripts (T2, T10)

| Command | Use |
|---|---|
| `npm run db:seed:gyms -w @gymbro/api` | real gyms only (`migrate` step of every deploy) |
| `npm run ops:delete-user -w @gymbro/api -- <email> --dry-run` | shows what would go (counts and user id, never the e-mail) |
| `npm run ops:delete-user -w @gymbro/api -- <email> --confirm` | deletes the account, its rows, its matches (with the chat of the other person) and the photo folder `MEDIA_ROOT/<userId>/` |

After `ops:delete-user … --confirm`, check the output for `media_cleanup_failed userId=<id>`. The
command still prints "Deleted …" and exits 0, but the photos are left: remove `MEDIA_ROOT/<id>/` by
hand. The CLI writes no `account_deleted` log event; keep its output line if you need a record.

## 4. Run order

1. **Kübra decides** (section 7): domain name, bundle IDs, gym list. Starts 2.1 Apple and 2.2 Google.
2. **Team, in parallel:** T1, T2, T3, T4, T6, T9 (with placeholders until the domain is known).
3. **Kübra:** 2.3 domain, 2.4 server (+ backups, firewall, SSH key), DNS A/AAAA for `api` and apex,
   2.5 Brevo account and domain authentication.
4. **Team:** T5, then T7: bootstrap the server, deploy. Kübra stores the SMTP key (2.8).
   Smoke test from the Mac: health check, sign-up with a real mail, the code arrives (check spam,
   check DKIM/DMARC pass in the mail headers), photo upload survives `docker compose up -d --force-recreate`.
5. **Team:** T8 backup; one restore check. Real tester data only after this.
6. **Kübra:** registers in the app herself (gym from the seed) and creates a second, complete
   **review account** for Apple (onboarding done, in the test gym).
7. **iOS:** Kübra runs the first `eas build -p ios --profile production` (2.7), then
   `eas submit -p ios`. In App Store Connect → TestFlight: create an **internal group** (Kübra) and test;
   then an **external group**, fill in test information (beta app description, feedback email,
   contact, sign-in data of the review account, privacy URL) and submit the build to
   **Beta App Review**. After approval, enable a **public link** with a tester limit (recommended 100; decision 2026-12-24; the link can be disabled again) or add testers by email. Testers install the
   **TestFlight** app and accept the invitation from the email.
   ([Apple: invite external testers](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers))
8. **Android:** team runs `eas build -p android --profile production`; Kübra uploads the `.aab` in Play
   Console to **Internal testing** (up to 100 testers, available within minutes), creates an email list
   with the testers' **Google account** addresses and sends them the opt-in link; testers accept and
   install from Google Play. If a public launch follows later, also release the same build to a
   **Closed testing** track (needs Google review; opt-in link only after publishing) and keep ≥ 12
   Android testers opted in for 14 days.
   ([Google: testing tracks](https://support.google.com/googleplay/android-developer/answer/9845334))
9. **Later builds:** JS-only fixes could use EAS Update, but it is not configured; for the test group
   simply build again (quota 15 per platform) and deploy the API with `deploy.sh`.

## 5. Costs

**Running costs per month (gross, 19 % VAT):**

| Item | EUR / month |
|---|---|
| Hetzner CPX12 HEL1 (9.99 net) | 11.89 |
| Hetzner Backups (20 %, 2.00 net) | 2.38 |
| Domain `.de` (~5 EUR/year) | ~0.45 |
| Brevo free, EAS free, Cloud Firewall, TLS (Let's Encrypt) | 0.00 |
| **Total** | **~14.72** (headroom ~5.28 to 20 EUR) |

Fallbacks if CPX12 HEL1 is unavailable: CX23 HEL1 ≈ 8.55 + 0.45 ≈ **9.00**; CPX12 Nuremberg
(11.99 net) ≈ 14.27 + 2.85 + 0.45 ≈ **17.57**. Both within budget.

**One-off / yearly, outside the monthly budget (D13):** Google Play Console **25 USD once**; Apple
Developer Program **99 USD per year** in local currency; domain first year ~5 EUR. Hourly billing for a
throw-away restore-test server: cents.

## 6. Risks for the test group

| Risk | Acceptable for a private test group? | Measure |
|---|---|---|
| **Apple Beta App Review** for external testers: the first build of a version gets a full review; Apple may reject for missing account deletion (5.1.1(v)), UGC without report/block (1.2) or an empty app | review risk accepted | complete review account, people in the deck (Kübra + 1–2 testers onboarded first), review note "closed, invite-only test group of one gym"; if rejected: add a deletion request path (mail) and answer the reviewer; TestFlight builds expire after 90 days (general Apple rule, not re-checked on 2026-12-15; rebuild in time) |
| **Google closed-test rule** (12 testers × 14 days) | yes: internal testing is enough for the group | start the closed track in parallel only if a public launch is planned; only Android testers with a Google account count |
| **No moderation** (report, block, auto-hide) | **accepted by Kübra on 2026-12-24 for the TestFlight public link** with a tester limit (100); Android stays an email list; Kübra removes accounts on request with `ops:delete-user` (T10) | disable the link if strangers show up; **not** acceptable: open Play track, any public promotion |
| **No legal texts** (terms draft, no imprint) | yes, with a short privacy notice (T6) and a tester info that this is a test and data is deleted afterwards | **not** acceptable for a public launch: B-15/B-17 stay Must |
| **No password reset, no in-app deletion** | yes, by hand: delete the account (T10), tester registers again | document in the tester info |
| Open sign-up API on the internet | yes with T3 rate limits and only the real gym seeded | watch Brevo's daily count |
| Single server, no staging | yes | Hetzner Backups + `pg_dump`, one restore check before real data |
| Mail lands in spam; Brevo account review or 300/day cap | yes | authenticated domain; invite testers in batches; Scaleway TEM fallback (ADR) |
| Test data mixes with later production data | open | Kübra decides whether the database is wiped before launch (section 7) |
| Personal data (photos, birth dates) of real people under a private operator | yes for a small consented group | privacy notice, EU hosting, deletion on request; not legal advice |

## 7. Open decisions for Kübra

1. **Domain name** (`<name>.de`) and **bundle ID / package name** (recommended: neutral, owner-based reverse domain, e.g.
   `de.<ownername>.gymbro`; cannot be changed after the first upload). Also open: display spelling GymBro vs GymBros.
2. **Gym list** for the seed: which gym(s), city, Wellpass yes/no.
3. **Android track:** internal testing only (fast, recommended for the group) or also start the closed
   test now to prepare a later launch (recommended only if a public launch is planned in Q1).
4. **Test data at launch:** wipe the database before a public launch (recommended) or keep tester accounts.
5. **D25 follow-up:** update `docs/architecture.md` §5 and the backlog to record that the test group is
   hosted before M5 (recommended, small doc task after this plan is approved).

## 8. Name check before a final public name (not legal advice)

Check: domain (denic.de); trademarks in DPMAregister and TMview, filtered to DE/EU, status registered or filed, Nice
classes 9, 42, 45 and possibly 41; app stores. The Unternehmensregister does not show trademarks.

## Sources (checked 2026-12-15)

- Apple Developer Program enrollment (99 USD, local currency, legal name, 2FA): https://developer.apple.com/help/account/membership/program-enrollment
- Apple TestFlight external testers (10,000, first build full review, email or public link): https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers
- Apple TestFlight test information: https://developer.apple.com/help/app-store-connect/test-a-beta-version/provide-test-information
- Google Play registration (25 USD, ID, Android device check): https://support.google.com/googleplay/android-developer/answer/6112435
- Google Play testing requirements (12 testers, 14 days, accounts after 13 Nov 2023): https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play testing tracks (internal: 100 testers, minutes): https://support.google.com/googleplay/android-developer/answer/9845334
- Hetzner Cloud regular performance (CPX12 HEL1 9.99 EUR net, IPv4 incl.): https://www.hetzner.com/cloud/regular-performance
- Hetzner Cloud cost-optimized (CX23 5.99 EUR net): https://www.hetzner.com/cloud/cost-optimized
- Hetzner billing FAQ (backups 20 %, hourly billing): https://docs.hetzner.com/cloud/billing/faq/
- Brevo free SMTP (300 mails/day): https://www.brevo.com/free-smtp-server/
- Brevo domain authentication (Brevo code, DKIM, DMARC): https://help.brevo.com/hc/en-us/articles/12163873383186
- Expo pricing (free plan builds, submit): https://expo.dev/pricing
- INWX `.de` price: https://www.inwx.de/en/de-domain
- Store rules overview: [knowledge note](../knowledge/store-publishing-rules.md)
