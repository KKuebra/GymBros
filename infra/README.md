# infra — production scaffold

Docker Compose for the single Hetzner Cloud server (CPX12, Helsinki) from
[`docs/architecture.md`](../docs/architecture.md) §5: Caddy (TLS), API, PostgreSQL 18.

**Status: scaffold only. Nothing is deployed and the setup has not run on a server.**

| File | Purpose |
|---|---|
| `docker-compose.prod.yml` | services `caddy`, `api`, one-shot `migrate` (`prisma migrate deploy`), `postgres` |
| `Caddyfile` | TLS via Let's Encrypt, only `/v1/*` is proxied to the API |
| `.env.example` | variable names; copy to `infra/.env` on the server |

The API image is built from the repository root with `apps/api/Dockerfile`.

Before the first deploy (separate tickets):

- backup: nightly `pg_dump` before the Hetzner backup window, tested restore
- gym seed file applied on deploy
- least-privilege database role for the API (no superuser)
- firewall (only 22, 80, 443), OS auto-updates, disk usage alert
- release pipeline: build, push to the GitLab registry, `pull` + `up -d`
