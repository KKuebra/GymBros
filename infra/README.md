# infra — production scaffold

Docker Compose for the single Hetzner Cloud server (CPX12, Helsinki) from
[`docs/architecture.md`](../docs/architecture.md) §5: Caddy (TLS), API, PostgreSQL 18.

**Status: scaffold only. Nothing is deployed and the setup has not run on a server.**

| File | Purpose |
|---|---|
| `docker-compose.prod.yml` | services `caddy`, `api`, one-shot `migrate` (`prisma migrate deploy`), `postgres` |
| `Caddyfile` | TLS via Let's Encrypt: `{$DOMAIN}` serves `site/`, `api.{$DOMAIN}` proxies only `/v1/*` (incl. image routes) to the API; security headers on both |
| `site/` | static privacy notice draft (`index.html`, `datenschutz.html`, `style.css`), German, no external resources; a draft Kübra must approve, not legal advice |
| `.env.example` | variable names; copy to `infra/.env` on the server. `DOMAIN` is the bare domain; DNS A/AAAA for it and for `api` |

The API image is built from the repository root with `apps/api/Dockerfile`
(`docker build --platform linux/amd64 -f apps/api/Dockerfile -t <tag> .`). It contains the built
`packages/shared`, Prisma and the migrations (the `migrate` service reuses it) and sets
`MEDIA_ROOT=/data/media`, a volume owned by `node`; mount a named volume there (T5).

Checked locally (2026-12-15): image builds for `linux/amd64`; `npm run db:migrate:deploy` applies all
migrations; the API starts as `node` with `NODE_ENV=production` and `GET /v1/health` returns 200;
`/data/media` is writable. Caddyfile passes `caddy validate`; the compose file passes `config`.

Before the first deploy (separate tickets):

- backup: nightly `pg_dump` before the Hetzner backup window, tested restore
- gym seed file applied on deploy
- least-privilege database role for the API (no superuser)
- firewall (only 22, 80, 443), OS auto-updates, disk usage alert
- release pipeline: build, push to the GitLab registry, `pull` + `up -d`
