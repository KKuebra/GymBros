# GymBro prototype: start guide

Fast end-to-end prototype (outside the clan pipeline). API contract: [api.md](api.md).
You need Node 26 (`nvm use`), npm, Docker, and Xcode (iOS simulator) or Expo Go on a phone.
Run everything from the **repository root**, on branch `feat/prototype`.

## 1. Install and configure (once)

```bash
npm install
cp apps/api/.env.example apps/api/.env          # development-only secrets
cp apps/mobile/.env.example apps/mobile/.env    # app -> API URL, see step 5
```

## 2. Database, migrate, seed

```bash
docker compose up -d --wait postgres            # PostgreSQL 18 on localhost:5432
npm run db:migrate:deploy -w @gymbro/api
npm run build -w @gymbro/api                    # also builds packages/shared
npm run db:seed -w @gymbro/api                  # 3 gyms (2 Wellpass) + 8 demo users (Lena, Emma: Wellpass; Noah: non-Wellpass gym) + demo posts for today
```

**Port 5432 already taken?** Use another host port and tell the API:

```bash
export POSTGRES_PORT=5433
docker compose up -d --wait postgres
sed -i '' 's/localhost:5432/localhost:5433/' apps/api/.env   # macOS sed
```

(Keep `POSTGRES_PORT` exported in every terminal that runs `docker compose`.)

## 3. Start the API

```bash
npm run start -w @gymbro/api                    # http://localhost:3000, keep it running
```

Check: `curl http://localhost:3000/v1/health`. OpenAPI UI: <http://localhost:3000/docs>.
After API code changes: `npm run build -w @gymbro/api`, then start it again.

## 4. Start the app

```bash
npm run build:shared                            # the app imports @gymbro/shared from dist/
npm run start -w @gymbro/mobile                 # Expo dev server
```

Press `i` for the iOS simulator. For a phone (Expo Go, same Wi-Fi) scan the QR code; the app
must reach the API through your Mac's LAN IP:

```bash
ipconfig getifaddr en0                          # e.g. 192.168.1.23
# apps/mobile/.env:  EXPO_PUBLIC_API_BASE_URL=http://192.168.1.23:3000
npm run start -w @gymbro/mobile -- -c            # restart, clears the cache
```

| Where the app runs | `EXPO_PUBLIC_API_BASE_URL` (no `/v1`) |
|---|---|
| iOS simulator (default in `.env.example`) | `http://localhost:3000` |
| Android emulator | `http://10.0.2.2:3000` |
| Phone with Expo Go | `http://<LAN IP>:3000` |

Changing `.env` needs a restart with `-c` (clears the bundler cache). `http` is accepted in
development only.

## 5. Click through

Register (birth date `TT.MM.JJJJ`, 18+) -> verification code -> gym (pick **Demo Gym Mitte**, or tick Wellpass instead) ->
level questionnaire -> profile (name, photo optional) -> training goals (optional) -> swipe -> match -> matches tab -> chat.

**Level questionnaire:** choose a sport (Kampfsport and Laufen / Ausdauer ask for a discipline), answer
three dropdown questions, tap "Level ermitteln". If the answers do not settle the level, one follow-up
question appears. Every sport (and discipline) is assessed separately; "Weitere Sportart einstufen" repeats
the flow, one assessed sport is enough to continue (an open level counts). Edit later via
profile -> "Level ändern". Texts and rules: [`docs/shared/reference/level-assessment.md`](../reference/level-assessment.md)
(clickable sketch: `level-assessment.html`). After pulling this change run
`npm run db:migrate:deploy -w @gymbro/api` (old self-ratings are carried over as sports with an open answer list).

Try the new parts: **Swipen** tab -> "Filter ändern" (Sportart, Level von/bis, Trainingsziele; e.g.
Bodybuilding only), **Geliked** tab ("Von mir geliked": every like, withdraw with "Zurücknehmen"),
**Profil** tab -> "Trainingsziele ändern". Demo users carry goals and different sports (Jonas, Tim,
Emma do Bodybuilding).

**Verification code:** no mail is sent. Print the code of the newest mail in the outbox:

```bash
grep -ohE '[0-9]{6}' "$(ls -t apps/api/.mail-outbox/*.eml | head -1)"
```

Valid 15 minutes, 5 wrong tries lock it (request a new code in the app).

## 6. Get a match

Demo users are verified and complete. Password for all: `Demo-Passwort-1`
(`mia | jonas | lena | tim | sophie | leon | emma | noah` + `@demo.gymbros.local`), all in
**Demo Gym Mitte**. Mia, Jonas, Lena, Tim and Sophie like everyone in their gym, but only
people who are complete (gym + level questionnaire + profile). So after you finished onboarding:

```bash
npm run demo:like-back -w @gymbro/api           # dev-only script, safe to run again
```

Now swipe right in the app on Mia, Jonas, Lena, Tim or Sophie: it is a match. Leon, Emma and
Noah do not like back. To answer in the chat, sign in as a demo user (e.g. `lena@...`) on a
second simulator, or with curl:

```bash
TOKEN=$(curl -s localhost:3000/v1/auth/sessions -H 'Content-Type: application/json' \
  -d '{"email":"lena@demo.gymbros.local","password":"Demo-Passwort-1"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')
curl -s localhost:3000/v1/matches -H "Authorization: Bearer $TOKEN"
```

## 7. Community (training posts)

Tab **Community**: take an instant photo (camera only, not in the iOS simulator: no camera there,
use a phone with Expo Go), optional caption, post. The photos of the others (today only) unlock
after your own post today; next day it is locked again. Own old posts: **Profil -> Meine Bilder**.
Rules and endpoints: [api.md](api.md) section 7.

Demo users get a post for **today** when you run the seed. The feed resets every day, so on the
next day run (API stopped or running, the script only needs the database):

```bash
npm run build -w @gymbro/api
npm run demo:refresh-posts -w @gymbro/api       # idempotent: users who already posted today are skipped
```

Visibility follows the deck rule: in **Demo Gym Mitte** you see Mia, Jonas, Sophie plus the
Wellpass users Lena and Emma; Noah (Pulse Studio, no Wellpass gym) only sees his own gym.

## Behaviour to know

- **Chat is polled** every 3 s (no sockets in the prototype). Not built: password reset,
  account deletion, push.
- Tokens live in `expo-secure-store`; a 401 triggers one token refresh and a retry.
- Uploaded photos: `apps/api/.media/`; mails: `apps/api/.mail-outbox/` (both git-ignored).

## Tests

```bash
npm run lint && npm test && npm run build
DATABASE_URL=postgresql://gymbro:gymbro@localhost:5432/gymbro \
  npm run test:integration -w @gymbro/api       # real PostgreSQL (use your port)
```

## Reset

```bash
docker compose down -v                          # deletes the database
rm -rf apps/api/.media apps/api/.mail-outbox    # photos must go with the database
```

then repeat step 2.
