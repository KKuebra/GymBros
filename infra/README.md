# infra — production scaffold

Docker Compose for the single server (Kübra's existing netcup VPS, decision 2026-12-23; originally planned as Hetzner CPX12) from
[`docs/architecture.md`](../docs/architecture.md) §5: Caddy (TLS), API, PostgreSQL 18.

**Status: the compose file passes `config` and a full local run (2026-12-15). The scripts in `scripts/` (T7, T8) were checked with shellcheck and against a local Docker (2026-12-23); nothing is deployed and it has not run on the server.**

| File | Purpose |
|---|---|
| `docker-compose.prod.yml` | `caddy`, `api`, one-shot `migrate` (`prisma migrate deploy`, then `db:seed:gyms`), `postgres` |
| `Caddyfile` | TLS via Let's Encrypt: `{$DOMAIN}` serves `site/`, `api.{$DOMAIN}` proxies only `/v1/*` (incl. image routes) to the API; security headers on both |
| `site/` | static privacy notice draft (`index.html`, `datenschutz.html`, `style.css`), German, no external resources; a draft Kübra must approve, not legal advice |
| `postgres-init/10-app-role.sh` | creates the restricted database role of the API on the first start of an empty `pgdata` volume; must stay executable (mode 755) |
| `scripts/` | server bootstrap, deploy, secrets, backup and restore check (see the runbook below) |
| `.env.example` | all variables, no values; copy to `infra/.env` on the server (mode 600). `DOMAIN` is the bare domain; DNS A/AAAA for it and for `api` |

## Compose layout

- **No registry.** `API_IMAGE` is a local tag (git SHA). `api` and `migrate` use `pull_policy: never`; the image
  arrives with `docker save | ssh docker load` (T7). Build: `docker build --platform linux/amd64 -f apps/api/Dockerfile -t gymbro-api:<sha> .`
  from the repository root.
- **Networks.** `edge` (Caddy and API; the API needs outbound access for SMTP) and `backend`, which is `internal`
  (API, migrate, PostgreSQL; no route to the internet). PostgreSQL is on `backend` only.
- **Ports.** Only Caddy publishes 80, 443/tcp and 443/udp. The API only `expose`s 3000: it trusts exactly one proxy
  hop (`trust proxy` = 1), so nothing but Caddy may reach it.
- **Volumes.** `pgdata`, `media` (`/data/media`, uploaded photos), `caddy_data`, `caddy_config`.
- **Secrets** come only from `infra/.env` (git-ignored): `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `JWT_SECRET`,
  `CODE_HMAC_SECRET`, `SMTP_KEY`. Compose refuses to start when a required one is missing. They must be URL-safe
  (hex), because compose builds the database URLs from them. `MAIL_TRANSPORT` is fixed to `smtp`.
- **Restart and logs.** `restart: unless-stopped`, `json-file` log rotation (10 MB x 3), healthchecks on all
  long-running services; `api` waits for `migrate`, Caddy for a healthy API.
- **Database roles.** `POSTGRES_USER` owns the schema and runs `migrate` (migrations, gym seed). The API connects as
  `APP_DB_USER` (`gymbro_app`): select, insert, update, delete on all tables and sequence use, no DDL, no superuser.
  `postgres-init` runs only when `pgdata` is empty. On an existing volume, run that SQL once by hand.
- **Gym seed.** `migrate` fails in production while the placeholder gym is in
  `apps/api/src/database/seed/gyms.production.ts` (intended: Kübra supplies the real gyms first).
- **Prisma and libssl.** `prisma migrate` prints a "failed to detect libssl" warning in the slim image. It is only the
  CLI; migrations and the API (driver adapter, no query engine) run fine, so no `openssl` was added.

Checked locally (2026-12-15) with `DOMAIN=localhost`, Caddy's internal CA and remapped ports: migrate applies all
migrations and seeds, API healthy and `NODE_ENV=production`, `/v1/health` 200 over HTTPS through Caddy, privacy
page 200, media volume writable, `gymbro_app` can read and write rows but not create or drop tables, the
`backend` network is internal. Not run: real SMTP delivery, Let's Encrypt, the production seed guard end to end
inside compose (the guard itself was run in the image and fails as intended).

## Runbook (netcup VPS, `korkmaz-apps.de`)

Domain: `DOMAIN=gymbro.korkmaz-apps.de` (privacy page) and `api.gymbro.korkmaz-apps.de` (API). Mail is sent from
`no-reply@korkmaz-apps.de` (Brevo; the sender domain is `korkmaz-apps.de`).

**0. Before the first deploy**

- Fill `apps/api/src/database/seed/gyms.production.ts` with the real gyms and commit. While the placeholder is still
  there, `migrate` fails on purpose (production seed guard) and the API never starts. `deploy.sh` stops with the
  migrate log in that case.
- DNS at the domain provider: `A` for `gymbro` and for `api.gymbro` pointing to the server's IPv4 (optional `AAAA`
  for IPv6). Caddy requests the certificates once DNS resolves; ports 80 and 443 must be reachable.

**1. Bootstrap (once, from the Mac)**

```sh
infra/scripts/bootstrap-remote.sh root@<server-ip> gymbro.korkmaz-apps.de
```

Uploads the scripts to a temporary directory, runs `bootstrap.sh` and removes the upload. Optional
`MAIL_FROM='GymBro <no-reply@korkmaz-apps.de>'` (default: the parent domain). It is safe to re-run. It
installs Docker only if missing, creates `/opt/gymbro`, writes `/opt/gymbro/.env` (mode 600) with generated secrets
(never printed) and installs the nightly backup timer. It aborts, changing nothing, if something else already listens on
80 or 443.

**2. Secrets that are not generated (hidden input)**

```sh
ssh -t root@<server-ip> /opt/gymbro/scripts/set-secret.sh SMTP_USER
ssh -t root@<server-ip> /opt/gymbro/scripts/set-secret.sh SMTP_KEY
```

**3. Deploy (every release, from the Mac, clean git tree)**

```sh
infra/scripts/deploy.sh root@<server-ip>
```

Builds `gymbro-api:<git sha>` for linux/amd64, ships it with `docker save | ssh docker load`, copies compose file,
Caddyfile, `site/`, `postgres-init/` and `scripts/` to `/opt/gymbro`, then runs `docker compose -p gymbro up -d` and waits
until the API is healthy. It prints `https://api.gymbro.korkmaz-apps.de/v1/health`. The `.env` is never overwritten
(only `API_IMAGE` changes).

**4. Backups (T8)**

`gymbro-backup.timer` runs `/opt/gymbro/scripts/backup.sh` daily at 03:30 server time: `pg_dump -Fc` as database owner
and a tar of the media volume into `/opt/gymbro/backups` (mode 700), newest 7 of each kept. Run by hand:
`ssh root@<server-ip> /opt/gymbro/scripts/backup.sh`. Check the timer: `systemctl list-timers gymbro-backup.timer`.

netcup has no automatic backup here, so the copies on the server alone do not survive losing the server. Pull them to the
Mac regularly (for example weekly):

```sh
rsync -av --delete root@<server-ip>:/opt/gymbro/backups/ ~/Backups/gymbro/
```

Restore check (restores the newest dump into a throwaway `postgres:18` container without network, prints table and
migration counts, removes only that container). Run it once before real tester data arrives and after changes to the
backup:

```sh
ssh root@<server-ip> /opt/gymbro/scripts/restore-check.sh
```

Real restore (disaster): `docker exec -i gymbro-postgres-1 pg_restore -U gymbro -d gymbro --clean --if-exists --no-owner < db-<stamp>.dump`
into a fresh stack, and `tar xzf media-<stamp>.tar.gz` into the `gymbro_media` volume.

**Coexisting with other services on the same host**

- Everything GymBro creates is namespaced: compose project `gymbro`, volumes `gymbro_*`, networks `gymbro_*`, files in
  `/opt/gymbro`, units `gymbro-backup.*`. The scripts never stop, remove or reconfigure anything else; no
  `docker system prune`, no existing config is overwritten.
- Ports 80, 443/tcp and 443/udp are needed by Caddy. If your bot already uses them, bootstrap aborts. Solving that
  (a shared reverse proxy) is a manual decision.
- Firewall: an inactive ufw is left alone (enabling it could cut off the bot or SSH); bootstrap prints a recommendation.
  An already active ufw gets allow rules for 80/tcp, 443/tcp, 443/udp. Ports published by Docker bypass ufw.
- Not done by the scripts: SSH hardening and `unattended-upgrades` (they change host config), a disk usage alert.
- Old `gymbro-api:<sha>` images stay on the server; remove them by hand (`docker image rm gymbro-api:<sha>`) when disk
  space gets tight.

Open before real tester data: the gym list (step 0), firewall decision, disk usage alert.
