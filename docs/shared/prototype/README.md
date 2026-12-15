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
npm run db:seed -w @gymbro/api                  # 3 gyms (2 Wellpass) + 80 demo users + demo posts for today (about 40 s on an empty database, 10 s when run again)
```

**Port 5432 already taken?** Use another host port and tell the API. Put the port into a git-ignored
`.env` in the repository root; `docker compose` reads it in every terminal, nothing else does:

```bash
echo "POSTGRES_PORT=5433" >> .env
docker compose up -d --wait postgres
sed -i '' 's/localhost:5432/localhost:5433/' apps/api/.env   # macOS sed
```

**Keep a database from another checkout** (e.g. a former worktree): the compose project name comes from
the folder name, so a new folder would start an empty database. Add the old project name to the root `.env`
(`COMPOSE_PROJECT_NAME=<old folder name>`, same `POSTGRES_PORT`), then `docker compose up -d --wait postgres`
reuses the running container and its volume. Copy `apps/api/.env`, `apps/mobile/.env`, `apps/api/.media/`
and `apps/api/.mail-outbox/` from the old checkout too; photos must match the database.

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
(clickable sketch: `level-assessment.html`). Old self-ratings are carried over by the migration as
sports without answers (strength -> Powerlifting, boxing -> Kampfsport · Boxen, cardio -> Laufen / Ausdauer ·
Mehrere Ausdauersportarten).

**Swipe filter:** **Swipen** tab -> "Filter ändern": Sportarten as multi-select chips ("Alle Sportarten" is
selected while none is picked; tapping it clears the choice). People match if they assessed **at least one** chosen
sport. For every chosen sport with disciplines (Kampfsport, Laufen / Ausdauer) its **Disziplin** chips appear,
grouped under the sport name and multi-select: no discipline chosen = the whole sport, some chosen = only
people who assessed exactly those. Deselecting a sport drops its disciplines. Without a sport the level range is
not offered (it needs one); with sports it is "Jedes Level" or "Level eingrenzen" (von/bis) and applies to the
chosen sports and disciplines. Plus Trainingsziele (at least one shared goal). People with "Level noch offen"
show up without a level range, but not once a range is set (team decision). The active filter is shown as
**chips** above the cards (one per sport, e.g. "🥊 Kampfsport: Boxen, Muay Thai", "🏁 HYROX"; more than two
disciplines read "Boxen, Muay Thai +2", more than three sports end in a "+2" chip; then the level range by short
level names and goals with their icon): tap a chip to drop it (the "+2" chip drops nothing and opens the filter sheet), or "Filter" (with the number of
active filters) to open the filter sheet. The bar never scrolls away; without a filter it reads "Keine Filter aktiv". Try Kampfsport
(Boxen + Muay Thai) together with HYROX, or Bodybuilding with level von "Mit Trainingserfahrung" bis "Fortgeschritten".

**Profile texts:** onboarding profile step and **Profil** -> "Name, Foto und Texte ändern" (all optional):
"Darin bin ich stark" (max 80 characters) and "Suche Partner für" (sports/disciplines to pick plus a free text,
max 80 characters). They appear on the swipe card, in the own profile and for a match partner at the top of the
chat.

**Look (design variant A "Fullbleed", styleguide §12):** the deck card is a full-size photo with the info on a dark
gradient: yellow "Sucht: …" pill, name, gym, up to two sport badges (level bars + short level name), goal icons and
"Stark in". Drag sideways shows the stamps "LET'S TRAIN" / "NOPE"; ✕ / ✓ fly the card out the same way. Scroll the card
down for the full profile (all sports with full level names, goals, "Sucht Partner für", strengths); ⓘ scrolls there.
Swiping sideways works at any scroll position; the next card starts at the top. The full-screen profile detail is only
used from the **Geliked** grids.

**Likes:** **Geliked** tab (count badge on the tab) with two segments, both as a photo grid; tap a tile for the
full profile. **Mich geliked**: people who liked you and on whom you have not decided yet (✓ = match and match
dialog, ✕ = skip); they also stay in your swipe deck. **Von mir geliked**: every like, "Match" marks a match,
✕ withdraws the like (ends a match).

**Swipe tutorial:** the first time the swipe tab opens, an overlay explains the gestures (left half "NOPE", right
half "LET'S TRAIN", "Nach unten scrollen: ganzes Profil ansehen"). "Verstanden" stores that in `expo-secure-store` on the device, so it
shows once per installation (reinstall the app to see it again). The decision buttons are round icons (✕ / ✓).
**Goals:** **Profil** tab -> "Trainingsziele ändern"; goals appear on the deck cards.

**Verification code:** no mail is sent. Print the code of the newest mail in the outbox:

```bash
grep -oE 'lautet: [0-9]{6}' "$(ls -t apps/api/.mail-outbox/*.eml | head -1)"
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

Open **Geliked** -> **Mich geliked**: the demo users who like you are listed there; ✓ on a tile matches at once.
To test several times with a fresh account, or to limit the script to your account (faster, nobody else gets likes),
pass your e-mail: `npm run demo:like-back -w @gymbro/api -- you@example.com`. Or swipe right in the app on Mia, Jonas, Lena, Tim or Sophie: it is a match. Leon, Emma and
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

## Demo data and scripts

| Command (repo root, after `npm run build -w @gymbro/api`) | What it does | Safe to repeat |
|---|---|---|
| `npm run db:seed -w @gymbro/api` | dev only (refuses `NODE_ENV=production`): 3 gyms, 80 demo users (level questionnaire, goals, profile texts, photo), demo posts for today | yes |
| `npm run demo:like-back -w @gymbro/api` | dev only (refuses production): the 13 "like everyone" demo users (Mia, Jonas, Lena, Tim, Sophie and 8 generated ones) like every complete person they can see (also you, after onboarding); optional argument `-- <e-mail>` likes only that account | yes |
| `npm run demo:refresh-posts -w @gymbro/api` | dev only (refuses production): 42 demo users (6 core users and every second generated one) post for today (the community feed resets daily) | yes |

Production tooling (not needed locally): `npm run db:seed:gyms -w @gymbro/api` seeds only the real gyms from
`apps/api/src/database/seed/gyms.production.ts`; `npm run ops:delete-user -w @gymbro/api -- <email> --dry-run|--confirm`
deletes one account with its data and photos. Details: [deploy-test-group.md](deploy-test-group.md).

The 8 users below are the fixed core. The seed adds **72 generated users** (German first names such as
Anna, Ben, Clara ...; `<name>@demo.gymbros.local`, same password): 37 in Demo Gym Mitte, 21 Wellpass without
a gym, 7 in Iron Temple Demo (Wellpass gym), 7 in Pulse Studio Demo (not visible from Mitte). Each has one or two
assessed sports/disciplines (Boxen, BJJ, Muay Thai, Judo, MMA, Laufen, Radfahren, Schwimmen, HYROX, CrossFit,
Calisthenics, Powerlifting, Bodybuilding, Fitness) at level 1-3 or "Level noch offen" (9 users), two
goals and mostly both profile texts. Demo chats between demo users are not seeded.

| Demo user | Studio | Level (questionnaire) | Goals |
|---|---|---|---|
| Mia | Demo Gym Mitte | Powerlifting 2, Laufen 1 | Allgemeine Fitness, Abnehmen |
| Jonas | Demo Gym Mitte | Bodybuilding 3 | Muskelaufbau, Wettkampfvorbereitung |
| Lena | Wellpass | Boxen 2, Laufen 3 | Ausdauer, Abnehmen |
| Tim | Demo Gym Mitte | Powerlifting 3, Bodybuilding 2 | Muskelaufbau, Kraft |
| Sophie | Demo Gym Mitte | Mehrere Ausdauersportarten 2 | Ausdauer, Beweglichkeit |
| Leon | Demo Gym Mitte | Boxen 1, Powerlifting 1 | Allgemeine Fitness |
| Emma | Wellpass | Bodybuilding 1, Radfahren 2 | Muskelaufbau, Abnehmen |
| Noah | Pulse Studio (no Wellpass) | Powerlifting 2, Allgemeines Fitnesstraining: Level offen | Kraft |

(1 Anfänger, 2 Mit Trainingserfahrung, 3 Fortgeschritten.)

## Update after pulling (restart)

Stop the API and Expo (Ctrl+C), then from the repository root:

```bash
npm install
npm run db:migrate:deploy -w @gymbro/api        # level questionnaire, goals + filter, training posts, profile texts + discipline filter
npm run build -w @gymbro/api                    # also builds packages/shared
npm run db:seed -w @gymbro/api                  # keeps your data, updates demo users, posts for today
npm run start -w @gymbro/api
npm run start -w @gymbro/mobile -- -c           # second terminal; -c clears the bundler cache
```

Your own account keeps working: old self-ratings became questionnaire results, so you are not sent
back to onboarding. Reload the app (shake -> Reload) if it was open.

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
docker compose down -v                          # deletes the database (of COMPOSE_PROJECT_NAME, if set)
rm -rf apps/api/.media apps/api/.mail-outbox    # photos must go with the database
```

then repeat step 2.
