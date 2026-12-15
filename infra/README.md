# infra — production scaffold

Docker Compose for the single Hetzner Cloud server (CPX12, Helsinki) from
[`docs/architecture.md`](../docs/architecture.md) §5: Caddy (TLS), API, PostgreSQL 18.

**Status: the compose file passes `config` and a full local run (2026-12-15); nothing is deployed and it has not run on a server.**

| File | Purpose |
|---|---|
| `docker-compose.prod.yml` | `caddy`, `api`, one-shot `migrate` (`prisma migrate deploy`, then `db:seed:gyms`), `postgres` |
| `Caddyfile` | TLS via Let's Encrypt: `{$DOMAIN}` serves `site/`, `api.{$DOMAIN}` proxies only `/v1/*` (incl. image routes) to the API; security headers on both |
| `site/` | static privacy notice draft (`index.html`, `datenschutz.html`, `style.css`), German, no external resources; a draft Kübra must approve, not legal advice |
| `postgres-init/10-app-role.sh` | creates the restricted database role of the API on the first start of an empty `pgdata` volume; must stay executable (mode 755) |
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

Before the first deploy (separate tickets):

- T7: `infra/scripts/bootstrap.sh` (generates the secrets into `.env`, including `APP_DB_PASSWORD`), `deploy.sh`;
  copying `infra/` must keep `postgres-init/10-app-role.sh` executable
- T8: nightly `pg_dump` before the Hetzner backup window, tested restore
- real gyms in `gyms.production.ts`
- firewall (only 22, 80, 443), OS auto-updates, disk usage alert
