# infra — production scaffold

Docker Compose for the single server (Kübra's existing netcup VPS, decision 2026-12-23; originally planned as Hetzner CPX12) from
[`docs/architecture.md`](../docs/architecture.md) §5: API and PostgreSQL 18 behind the **shared Caddy** that already runs
on the server for several projects.

**Status: the compose file and the scripts were validated locally on 2026-12-23 (shellcheck, `compose config`, a full smoke
run behind a throwaway Caddy on a throwaway network). Nothing is deployed and it has not run on the server.**

| File | Purpose |
|---|---|
| `docker-compose.prod.yml` | `api`, one-shot `migrate` (`prisma migrate deploy`, then `db:seed:gyms`), `postgres`, `backup`; no Caddy, no published ports |
| `proxy/site.caddy` | template for the shared Caddy: `__DOMAIN__` serves `site/`, `api.__DOMAIN__` proxies only `/v1/*` to `gymbro-api:3000`; security headers, access log. Rendered and published by `scripts/publish-site.sh` |
| `site/` | static privacy notice draft (`index.html`, `datenschutz.html`, `style.css`), German, no external resources; a draft Kübra must approve, not legal advice |
| `postgres-init/10-app-role.sh` | creates the restricted database role of the API on the first start of an empty `pgdata` volume; must stay executable (mode 755) |
| `scripts/` | server bootstrap, host check, deploy, publish, secrets, backup and restore check (see the runbook below) |
| `.env.example` | all variables, no values; lives at `~/apps/gymbro/.env` on the server (mode 600). `DOMAIN` is the bare domain; DNS A/AAAA for it and for `api.<DOMAIN>` |

## Server facts this setup relies on

- Debian 13, user `kuebra` (SSH alias `netcup`, key auth) in the groups `sudo` and `docker`. **No root and no sudo are used
  anywhere**; Docker and `docker compose` work for the user.
- The shared proxy is the compose project `proxy` in `/opt/proxy` (Caddy 2, publishes 80, 443/tcp, 443/udp). Projects
  join its external Docker network `proxy` and **never publish ports themselves**. GymBro never edits the proxy stack.
- Sites are published with `/opt/proxy/bin/publish-site <project> <dir>`: the directory (with a `site.caddy` and any assets)
  becomes `/etc/caddy/sites/<project>/` in the Caddy container; the helper validates by reloading and rolls back on error.
- The shared Caddy has no `DOMAIN` variable, so the domain is rendered into `site.caddy` at deploy time. Snippet names are
  global across all sites, so GymBro's carry the prefix `gymbro_`.
- Other containers (`rechnungsbot`, `withloaf`, `backbuch`, `proxy`) and their volumes and networks are never touched.
  Everything GymBro creates is namespaced: compose project `gymbro`, volumes `gymbro_*`, network `gymbro_backend`, files
  in `~/apps/gymbro`, site `/etc/caddy/sites/gymbro`.

## Compose layout

- **No registry.** `API_IMAGE` is a local tag (git SHA). `api` and `migrate` use `pull_policy: never`; the image
  arrives with `docker save | ssh docker load`. Build: `docker build --platform linux/amd64 -f apps/api/Dockerfile -t gymbro-api:<sha> .`
  from the repository root.
- **Networks.** `proxy` is external (name from `PROXY_NETWORK`, default `proxy`); only `api` joins it, under the unique
  alias `gymbro-api`, and it is an ordinary bridge, so the API can still reach the SMTP relay. `backend` is `internal`
  (API, migrate, backup, PostgreSQL; no route to the internet). PostgreSQL is on `backend` only.
- **Ports.** Nothing is published. The API trusts exactly one proxy hop (`trust proxy` = 1): the shared Caddy.
- **Volumes.** `pgdata`, `media` (`/data/media`, uploaded photos), bind mount `./backups` (see Backups).
- **Secrets** come only from `.env` (git-ignored): `POSTGRES_PASSWORD`, `APP_DB_PASSWORD`, `JWT_SECRET`,
  `CODE_HMAC_SECRET`, `SMTP_KEY`. Compose refuses to start when a required one is missing. They must be URL-safe
  (hex), because compose builds the database URLs from them. `MAIL_TRANSPORT` is fixed to `smtp`.
- **Restart and logs.** `restart: unless-stopped`, `json-file` log rotation (10 MB x 3), healthchecks on API and
  PostgreSQL; `api` waits for `migrate`.
- **Database roles.** `POSTGRES_USER` owns the schema and runs `migrate` (migrations, gym seed). The API connects as
  `APP_DB_USER` (`gymbro_app`): select, insert, update, delete on all tables and sequence use, no DDL, no superuser.
  `postgres-init` runs only when `pgdata` is empty. On an existing volume, run that SQL once by hand.
- **Gym seed.** `migrate` loads the curated clubs (`apps/api/src/database/seed/gyms.curated.ts`), then the OpenStreetMap
  snapshot (`apps/api/src/database/seed/osm/gyms.osm.json`, © OpenStreetMap contributors, ODbL 1.0). It never changes
  the Wellpass flag or status of existing gyms and deletes nothing. A missing or invalid file fails `migrate`.
- **No standalone variant.** The earlier setup with its own Caddy (own `Caddyfile`, ports 80/443) was removed: it cannot
  run next to the shared proxy and keeping it would mean a second, untested path. It is in git history (commit `b6202ed`).
- **Prisma and libssl.** `prisma migrate` prints a "failed to detect libssl" warning in the slim image. It is only the
  CLI; migrations and the API (driver adapter, no query engine) run fine, so no `openssl` was added.

Checked locally (2026-12-23) with a throwaway network `gbtest-proxy` and a throwaway `caddy:2` (`local_certs`, test domain
`gymbro.test`, a stand-in for `publish-site`): bootstrap (idempotent, `.env` mode 600), migrate, API healthy, `/v1/health`
200 over HTTPS through Caddy, `/docs` 404, privacy page 200 with headers, access log written, no published ports,
PostgreSQL only on `backend`, backup run, rotation, scheduled run by the loop, restore check. Not run: the real
`publish-site`, Let's Encrypt, real SMTP delivery, the gym seed end to end inside compose.

## Runbook (netcup VPS, `korkmaz-apps.de`)

Domain: `DOMAIN=gymbro.korkmaz-apps.de` (privacy page) and `api.gymbro.korkmaz-apps.de` (API). Mail is sent from
`no-reply@korkmaz-apps.de` (Brevo; the sender domain is `korkmaz-apps.de`).

**0. Before the first deploy**

- The gym catalog must be committed. Create the snapshot once on a developer machine (needs internet, refuses
  `NODE_ENV=production`): `npm ci && npm run osm:extract -w @gymbro/api`. Then match the curated clubs by hand with the
  candidates the script prints, enter their OSM ids in `apps/api/src/database/seed/gyms.curated.ts` and commit both
  files **before the first deploy**: an id added after its OSM row was loaded violates the unique key. If the seed
  fails, the API never starts and `deploy.sh` stops with the migrate log.
- DNS at the domain provider: `A` records `gymbro` and `api.gymbro` -> `202.61.237.139` (optional `AAAA` ->
  `2a03:4000:5c:5e8:e8db:89ff:fe49:3d1c`). The shared Caddy requests the certificates once DNS resolves.
- netcup Server Control Panel: remove the firewall policy "netcup Mail Block" (SMTP is blocked by default). Without it the
  API cannot send mail through Brevo on port 587.
- The deploy needs a clean git tree (the image is tagged with the commit).

**1. Bootstrap (once, from the Mac)**

```sh
infra/scripts/bootstrap-remote.sh gymbro.korkmaz-apps.de
```

Uploads the scripts to a temporary directory on `netcup`, runs `bootstrap.sh` as `kuebra` and removes the upload. Optional
`MAIL_FROM='GymBro <no-reply@korkmaz-apps.de>'` (default: the parent domain). Safe to re-run. It checks that Docker,
`docker compose`, the network `proxy` and `/opt/proxy/bin/publish-site` are usable (aborts otherwise, changing nothing),
creates `~/apps/gymbro` and writes `~/apps/gymbro/.env` (mode 600) with generated secrets (never printed) and the backup
user. It installs nothing and changes no firewall or proxy settings.

**2. Secrets that are not generated (hidden input)**

```sh
ssh -t netcup apps/gymbro/scripts/set-secret.sh SMTP_USER
ssh -t netcup apps/gymbro/scripts/set-secret.sh SMTP_KEY
```

**3. Deploy (every release, from the Mac, clean git tree)**

```sh
infra/scripts/deploy.sh
```

Checks the host (aborts clearly if the `proxy` network or `publish-site` is missing), builds `gymbro-api:<git sha>` for
linux/amd64, ships it with `docker save | gzip | ssh docker load`, copies compose file, `proxy/`, `site/`, `postgres-init/`
and `scripts/` to `~/apps/gymbro`, runs `docker compose -p gymbro up -d`, waits until the API is healthy, then renders
`proxy/site.caddy` and publishes it with `publish-site gymbro`. It ends with a public health check of
`https://api.gymbro.korkmaz-apps.de/v1/health` (only a note if DNS or the certificate is not ready yet). The `.env` is
never overwritten (only `API_IMAGE` changes). Publish alone: `ssh netcup apps/gymbro/scripts/publish-site.sh`.

**4. Backups (T8)**

Without root there is no systemd timer, and `cron` is not guaranteed on Debian minimal. So the compose project has a
`backup` service (`postgres:18` image, `scripts/backup-loop.sh`): it runs `scripts/backup.sh` daily at 03:30 container
time (UTC, so 04:30 or 05:30 local), as the SSH user (`BACKUP_UID`/`BACKUP_GID`). `pg_dump -Fc` as database owner and a tar of the media
volume go into `~/apps/gymbro/backups` (mode 700, owned by `kuebra`), newest 7 of each kept. A failed run is logged and
retried the next night. Run one by hand (do this once after the first deploy) and check the log:

```sh
ssh netcup docker exec gymbro-backup-1 /scripts/backup.sh
ssh netcup docker logs --tail 20 gymbro-backup-1
```

netcup has no automatic backup here, so the copies on the server alone do not survive losing the server. Pull them to the
Mac regularly (for example weekly):

```sh
rsync -av --delete netcup:apps/gymbro/backups/ ~/Backups/gymbro/
```

Restore check (restores the newest dump into a throwaway `postgres:18` container without network, prints table and
migration counts, removes only that container). Run it once before real tester data arrives and after changes to the
backup:

```sh
ssh netcup apps/gymbro/scripts/restore-check.sh
```

Real restore (disaster): `docker exec -i gymbro-postgres-1 pg_restore -U gymbro -d gymbro --clean --if-exists --no-owner < db-<stamp>.dump`
into a fresh stack, and `tar xzf media-<stamp>.tar.gz` into the `gymbro_media` volume.

**Coexisting with other services on the same host**

- The scripts never stop, remove or reconfigure anything else; no `docker system prune`, no sudo, no proxy edits. The
  only thing GymBro changes in the shared proxy is its own site, through the proxy's `publish-site`.
- The API is reachable by every container on the `proxy` network under `gymbro-api`; it has no published port.
- Firewall (ufw) and SSH hardening are the host's business and are not touched.
- Old `gymbro-api:<sha>` images stay on the server; remove them by hand (`docker image rm gymbro-api:<sha>`) when disk
  space gets tight.

Open before real tester data: the gym list (step 0), the mail block, a disk usage alert, one restore check.
