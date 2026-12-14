# Run the prototype API locally

Fast prototype (outside the clan pipeline). Contract: [api.md](api.md). Needs Node >= 25 (repo
says 26), npm and Docker.

## 1. First start

From the repository root:

```bash
npm install                                  # also runs `prisma generate`
cp apps/api/.env.example apps/api/.env       # development-only secrets, local database
docker compose up -d --wait postgres         # PostgreSQL 18 on localhost:5432
npm run db:migrate:deploy -w @gymbro/api     # create the tables
npm run build -w @gymbro/api                 # also builds packages/shared first
npm run db:seed -w @gymbro/api               # 3 gyms + 8 demo users
npm run start -w @gymbro/api                 # API on http://localhost:3000
```

Check: `curl http://localhost:3000/v1/health` -> `{"status":"ok",...}`.
OpenAPI UI: `http://localhost:3000/docs`.

**Port 5432 already taken** (another Postgres)? Start the database on another host port and point
the API at it:

```bash
POSTGRES_PORT=5433 docker compose up -d --wait postgres
# in apps/api/.env: DATABASE_URL=postgresql://gymbro:gymbro@localhost:5433/gymbro
```

## 2. After code changes

```bash
npm run build -w @gymbro/api && npm run start -w @gymbro/api
# or, in two terminals:  npm run build:watch -w @gymbro/api   and   npm run start:dev -w @gymbro/api
```

Reset everything: `docker compose down -v` (deletes the database), then repeat step 1 from the
`docker compose up` line. Uploaded photos live in `apps/api/.media/` (delete it too).

## 3. Reach the API from the app

- iOS simulator: `http://localhost:3000`
- Android emulator: `http://10.0.2.2:3000`
- Physical phone: `http://<LAN IP of this machine>:3000` (same Wi-Fi). The app allows `http` only
  in development builds.

## 4. Email verification without mail (local outbox)

No mail is sent. Every mail is written as an `.eml` file to `apps/api/.mail-outbox/`. After
`POST /v1/accounts` (or the resend endpoint) print the code of the newest mail:

```bash
grep -ohE '[0-9]{6}' "$(ls -t apps/api/.mail-outbox/*.eml | head -1)"
```

Enter it in the app (valid 15 min, 5 wrong tries lock it; request a new code if needed). Codes are
never logged. Demo users are already verified and need no code.

## 5. Demo data

Gyms: `Demo Gym Mitte (Berlin)`, `Iron Temple Demo (Hamburg)`, `Pulse Studio Demo (München)`.
Demo users train in **Demo Gym Mitte**, all with password `Demo-Passwort-1`
(`mia|jonas|lena|tim|sophie|leon|emma|noah@demo.gymbros.local`). Fake data only.

**Get a match quickly:** Mia, Jonas, Lena, Tim and Sophie like everyone who is complete in their
gym. A new user is only "complete" after gym + level form + profile, so:

1. register, verify, pick **Demo Gym Mitte**, fill the level form, create the profile,
2. run the seed again: `npm run db:seed -w @gymbro/api` (idempotent; the five users now like you),
3. swipe right on one of them: it is a match. Leon, Emma and Noah do not like back.

Log in as a demo user (e.g. `lena@demo.gymbros.local`) on a second simulator or with curl to
answer in the chat.

## 6. Tests

```bash
npm test -w @gymbro/api                                   # unit tests
npm run lint -w @gymbro/api && npm run build -w @gymbro/api
DATABASE_URL=postgresql://gymbro:gymbro@localhost:5432/gymbro \
  npm run test:integration -w @gymbro/api                 # register -> match -> chat, real PostgreSQL
```
