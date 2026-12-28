---
ticket_id: GB-043
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-042, GB-031, GB-032]
status: approved
---

# GB-043 — German and English by device language

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-7, US-11; AC-6,
> AC-32, AC-33, AC-34 app part, AC-35 links, AC-51 app part), `design.md` §3.2, §3.5, §3.6, §6.1, §6.2,
> §13, ADR "app language from the device, stored user locale", `preview/notes.md` (wording table, EN
> column). Kübra approved `expo-localization` on 2026-12-28.

## Goal
The app is German when the first device language is German and English otherwise, with a complete
English text set written in the release wording, dates and times formatted for the language, post times
shown in the gym country's time zone, the language sent at sign-up, and a helper that builds the
website links in the app language.

## Context
- Today: `shared/i18n/index.ts` fixes `lng: "de"`, one `de.json`; `features/training-posts/model/
  post-time.ts` formats with `Europe/Berlin`; `app.json` permission texts are German.
- The sign-up request gets `locale?: "de" | "en"` (GB-032 stores it and picks the email language).
  `FeedResponse` and `OwnPostsResponse` get `timeZone` (IANA, GB-031).
- Website URLs (GB-039): DE `/nutzungsbedingungen`, `/datenschutz`, `/hilfe`; EN `/en/terms`,
  `/en/privacy`, `/en/support`; OSM `https://www.openstreetmap.org/copyright`.
- FE tickets build against the contract in `design.md` §6 with a mocked API client. All contract
  types and constants (`AppLocale`, `SUPPORTED_LOCALES`, `CountryCode`, `COUNTRY_TIME_ZONES`, the
  `timeZone` fields of `FeedResponse` and `OwnPostsResponse`, the sign-up `locale`) come from
  `@gymbro/shared`, added by GB-027, GB-031 and GB-032 (hence `depends_on`). The app defines no local
  copies of them.

## Scope
- New dependency `expo-localization` (installed with `npx expo install`, config plugin lists `de` and
  `en` as supported languages for iOS).
- `shared/i18n`: language resolution, initialisation with `de` and `en`, complete `en.json`, key-parity
  unit test, `formatDate`/`formatTime` helpers.
- `shared/config`: `EXPO_PUBLIC_SITE_URL` (required), `EXPO_PUBLIC_STORE_URL` (optional), and
  `legalLinks(language)`.
- Post time in feed and own posts uses the response's `timeZone`.
- `locale` in the sign-up request.
- Localised permission texts for camera and photos (English device shows English prompts).

## Out of scope
- A language setting in the app, Thai, right-to-left layouts, plural rules beyond de/en.
- Translating user-generated content (names, chat, post captions, OSM gym names).
- The legal pages and the consuming screens (GB-044, GB-045, GB-046 use `legalLinks`).
- Changing the language while the app runs (iOS restarts the app when the per-app language changes; the
  language is read once at start).
- Server-side texts (the API returns codes only; emails are GB-032).

## Acceptance criteria

### Language choice
- **AC-1** (AC-32) — Given the device's first language tag has language code `de` (`de-DE`, `de-AT`,
  `de-CH`), Then the app language is `de`.
- **AC-2** (AC-32) — Given any other first language code (`en-GB`, `th-TH`, `fr-FR`) or no language
  list at all, Then the app language is `en`.
- **AC-3** (AC-32) — Given the device language list `["en-US", "de-DE"]`, Then the app language is
  `en` (only the first entry counts).
- **AC-4** (AC-32) — Given the app, Then no screen offers a language setting.
- **AC-5** — Given the language is `en`, Then `i18n.language` is `en`; given a key is missing in the
  active language, Then the text of the other language is shown, never the key name (safety net; the
  parity test AC-8 keeps it from happening). Every language other than `de` resolves to `en`
  (English fallback, Kübra's decision).

### Complete English
- **AC-6** (AC-6, AC-33) — Given `en.json`, Then every text of the English column of the wording table
  in `preview/notes.md` that the app uses is present verbatim, and all other keys have English texts
  written in the same wording (training request, training partner, "Requests", "Let's train", no
  "like" or "match" as app terms).
- **AC-7** (AC-33) — Given the rendered app in `en` for the screens covered by component tests (tab
  bar, deck, requests, chats, chat, profile, gym choice, sign-up, sign-in, verify, onboarding forms,
  level form, community, own posts), Then no raw key (a string equal to a key path) is displayed.
- **AC-8** (AC-33) — Given `de.json` and `en.json`, Then a unit test fails unless both files have
  exactly the same set of key paths, and for each key the same set of interpolation placeholders
  (`{{name}}`, `{{count}}`, ...); plural variants (`_one`, `_other`) exist in both.
- **AC-9** (AC-33) — Given the `en.json` texts, Then none contains a German text copy (test: no
  string value equals its German value, except the allow-list `GymBro`, `Community`, `Chats`,
  `Wellpass` and similar names listed in the test file).

### Dates and times
- **AC-10** (AC-33) — Given `formatTime("2027-01-15T11:30:00Z", "de", "Europe/Berlin")`, Then the
  result is "12:30"; given `formatTime("2027-01-15T11:30:00Z", "en", "Asia/Bangkok")`, Then "18:30".
  Both languages use a 24-hour clock (`de` → locale `de-DE`, `en` → `en-GB`).
- **AC-11** (AC-33) — Given `formatDate("2027-01-15T11:30:00Z", "de", "Europe/Berlin")`, Then
  "15.01.2027"; with `en` then "15/01/2027" (numeric day/month/year as the locale produces).
- **AC-12** (AC-33) — Given no `timeZone` argument, Then the device time zone is used; given an
  invalid zone string, Then the device time zone is used and nothing throws.
- **AC-13** (AC-51 app) — Given a `FeedResponse` with `timeZone: "Asia/Bangkok"` and a post with
  `createdAt` "2027-01-15T11:30:00Z", Then `PostCard` shows the time "18:30"; with `timeZone:
  "Europe/Berlin"` it shows "12:30"; the own-posts screen does the same. The fixed `Europe/Berlin` and
  `de-DE` in `post-time.ts` are gone.
- **AC-13a** (AC-51 app) — Given a post whose server-computed post day is `"2027-01-15"`, Then the day
  label reads "15.01.2027" in `de` and "15/01/2027" in `en`; the day string is formatted without any
  time-zone conversion (the server already decided the day).
- **AC-14** (AC-33) — Given every place that shows a date or time (posts, chat times, own posts),
  Then it uses the helpers of AC-10/AC-11 and the app language.

### Sign-up and links
- **AC-15** (AC-34 app) — Given I submit the sign-up form in app language `en`, Then `POST /v1/accounts`
  contains `locale: "en"`; in `de` it contains `locale: "de"`.
- **AC-16** (AC-35) — Given `legalLinks("de")`, Then it returns `terms` = `{SITE}/nutzungsbedingungen`,
  `privacy` = `{SITE}/datenschutz`, `support` = `{SITE}/hilfe`; given `legalLinks("en")`, Then `{SITE}/en/
  terms`, `{SITE}/en/privacy`, `{SITE}/en/support`; both return `osmCopyright` =
  `https://www.openstreetmap.org/copyright`. `{SITE}` is `EXPO_PUBLIC_SITE_URL` without trailing slash.
- **AC-17** — Given `EXPO_PUBLIC_SITE_URL` is missing or invalid by the same rule that
  `shared/config/api-config.ts` applies to the API base URL, Then the app fails at start the same way;
  `EXPO_PUBLIC_STORE_URL` may be empty or missing, otherwise it must be valid by the same rule; the
  app's env documentation (`.env.example` / onboarding doc) lists both variables.

### Permission texts
- **AC-18** (AC-5, AC-33) — Given `app.json`, Then the camera and photos permission texts exist in
  German and English (Expo `locales` files), the German texts as in GB-042 AC-20 and the English texts
  "GymBro needs the camera so you can take a training photo." and "GymBro needs access to your photos
  so you can choose a profile picture and training photos."

## Edge cases
| Case | Expected |
|---|---|
| Device region is Thailand, language English | App is `en`; times shown in the post's time zone, not the device's |
| Device language German, user in Thailand | App is `de`; post times still in the gym country's zone |
| Post `createdAt` near midnight in `Asia/Bangkok` | Day label uses Bangkok's day (AC-13) |
| Language list empty or `getLocales()` returns `[]` | `en` (AC-2) |
| `Intl` lacks the zone on the device | Device zone, no crash (AC-12) |
| Very long English text in buttons | Wraps; no fixed heights (existing rule) |
| User changes the phone language later | New value read at next app start; the stored sign-up locale for emails is unchanged (ADR) |
| Gym or person names in Thai script | Shown as received, not transformed |

## API calls used
- `POST /v1/accounts`: request + `locale?: "de" | "en"` (GB-032). Unchanged `202`.
- `GET /v1/feed`, `GET /v1/me/posts`: responses + `timeZone: string` (IANA; GB-031). Nothing else
  changes.

## Texts reference
The whole English column of the wording table in `preview/notes.md` (every row), plus English texts for
all existing German keys. English texts not in the table are drafted by the developer in the same
wording and reviewed by Kübra in the PR. German texts stay as they are (GB-042).

## Test notes
- Unit: language resolution with mocked `getLocales()` (AC-1 to AC-3); key and placeholder parity
  (AC-8); no copied German (AC-9); formatters with fixed instants and zones (AC-10 to AC-12);
  `legalLinks` (AC-16); config validation (AC-17).
- Component: sign-up request body with a mocked API client (AC-15); `PostCard` and own posts with a
  mocked response `timeZone` (AC-13); raw-key scan in `en` (AC-7).
- Verify once in a dev build on an iPhone simulator (device language German, English, Thai) and record
  the result in the test report. There is no fallback to `Intl` for the device language (design §16,
  §17.1); `Intl.DateTimeFormat` stays only for formatting dates and times in a zone.
