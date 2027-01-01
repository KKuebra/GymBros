# 2026-12-28 — App language from the device; stored user locale for emails

> Architecture Decision Record. Software-architect, feature `app-store-release`
> ([design.md](../../features/app-store-release/design.md) §3.6). Changes the "German only" rule in
> `docs/architecture.md` §1 and §6.

## Status
proposed (2026-12-28); library `expo-localization` approved by Kübra on 2026-12-28 (listed in the
addendum of [the stack ADR](2026-12-09-tech-stack.md))

## Context
Decision C: German and English, the device language decides, English for every non-German device, no
in-app setting, no Thai. The verification email must arrive in the user's app language (AC-34); the
moderation mail is English. The app uses i18next with keys only; the API returns codes, never text.
The approved package list has no API to read the device language.

## Options
1. **`expo-localization`** (`getLocales()[0].languageCode`; config plugin `supportedLocales` lists the
   app's languages for iOS) — pro: documented Expo SDK module, first-party, free / contra: one new
   package (approval needed).
2. **`Intl.DateTimeFormat().resolvedOptions().locale` under Hermes + `CFBundleLocalizations` in
   `app.json`** — pro: no package / contra: not documented for this purpose; behaviour must be
   verified per iOS version.
3. **`Accept-Language` header on every request instead of a stored locale** — pro: always current /
   contra: mails sent outside a request (resend, future notices) have no header; server must parse
   headers.

## Decision
Option 1 for the app (approved 2026-12-28; option 2 stays only a rejected alternative, no fallback
path). The app language is `de` if the first
device language is German, else `en`; it is read once at start (iOS keeps the value while the app
runs). The sign-up request sends `locale: "de" | "en"`; the API stores it in
`users.locale text NOT NULL DEFAULT 'de' CHECK (locale IN ('de','en'))` and picks mail templates by
it. Existing users keep `de`. "Already registered" and "resend code" mails use the stored locale of
the existing account, never the request's. Website pages exist per language and the app opens the one
of its language.

## Consequences
- `en.json` must stay complete; a unit test compares key sets of `de.json` and `en.json`.
- A user who changes the phone language later still gets mails in the sign-up language; there are no
  other user mails today. When password reset or other mails arrive, add `PUT /v1/me/locale`.
- Source: https://docs.expo.dev/versions/latest/sdk/localization/ (checked 2026-12-28).
