---
ticket_id: GB-042
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-041]
status: approved
---

# GB-042 — Wording and positioning: training requests, tab "Anfragen", "GymBro"

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-1; AC-1 to AC-6),
> `design.md` §3.2, §7, §15, `discovery.md` "Positioning", `preview/notes.md` (flows 1, wording table),
> `preview/index.html` (deck, requests, match, chats, chat states). Kübra's decisions 2026-12-28: tab
> "Requests"/"Anfragen" with barbell icon; "Let's train"/"Lass uns trainieren". Accessibility is not a
> requirement (project override 2026-12-14).

## Goal
Every German text of the app speaks of training requests and training partners instead of likes and
matches, the tab bar shows "Anfragen" with a barbell icon instead of a heart, the deck buttons carry
visible captions, and the app is called "GymBro". Done before the store screenshots are taken.

## Context
- German only in this ticket. English is written in GB-043 from the same table (the EN column of the
  wording table is the source; AC-6).
- Today: tab key `likes` has label "Geliked" and icon `heart-outline`/`heart`
  (`app/(tabs)/_layout.tsx`); `de.json` has "GymBros" (4 places), "Like", "liken", "Geliked",
  "Match", "Matches", "Zurück liken"; `app.json` permission texts say "GymBros braucht ...".
- The tab route stays `likes` (no route rename). The tab badge (number of open requests) stays.

## Scope
- `de.json` texts of the groups below (keys may be renamed freely; texts are normative, taken verbatim
  from the DE column of the wording table in `preview/notes.md`).
- Tab bar label and icon; `RoundButton` captions on the deck card (GB-041); swipe stamp texts;
  toast after a sent request; requests screen; chat list and chat texts; match screen shared-sport line;
  `app.json` permission texts; name "GymBro" in all app code and config.
- Load-error texts of deck, requests and community (`deck.error`, `req.error`, `com.error`).

## Out of scope
- P8 ("NOPE" stamp), P9 (tab "Swipen", "Zum Swipen", "Swipe-Filter", "Weiter swipen") — not applied
  (story priorities). Those strings stay as they are.
- Menus with "...", report and block (GB-049, GB-050), empty-deck wording (GB-048), English texts and
  device language (GB-043), email wording (GB-032), website (GB-039/040).
- Migrating feature-local confirm dialogs to `ConfirmDialog`: only their texts change here.
- Renaming routes, API paths, code identifiers (`likes`, `matches` stay internal names).

## Acceptance criteria

### Tab bar and heart icon
- **AC-1** (AC-1) — Given the tab bar, Then the five tabs read "Swipen", "Community", "Chats",
  "Anfragen", "Profil"; the "Anfragen" tab uses icon `barbell-outline` when inactive and `barbell` when
  active; the number badge shows the count of open received requests as before.
- **AC-2** (AC-1) — Given the source of `apps/mobile/src`, Then no icon name contains `heart` and the
  icon `fitness` is not used.
- **AC-3** (AC-1) — Given `de.json`, Then no string value contains (case-insensitive) "like", "liken",
  "geliked" or "match" (as word or word part), except the text "LET'S TRAIN!" of the match screen title
  which is allowed; a unit test scans the file.

### Deck
- **AC-4** (AC-2) — Given the deck card, Then below the round buttons the visible captions read
  "Überspringen" (left) and "Lass uns trainieren" (right), implemented with the `RoundButton` caption
  of GB-041.
- **AC-5** (AC-2) — Given the swipe-right stamp and the tutorial title for swiping right, Then both use
  the text "Lass uns trainieren" (stamp may be styled uppercase); the left stamp "NOPE" and its tutorial
  text stay.
- **AC-6** (AC-2, AC-3) — Given I press "Lass uns trainieren" or swipe right on "Jonas" and he has not
  asked me, Then the toast "Trainingsanfrage an Jonas geschickt." is shown (Toast of GB-041) and the
  next card appears.
- **AC-7** (AC-4) — Given "Jonas" has already asked me, When I press "Lass uns trainieren", Then the
  match screen opens (no toast) with the title "LET'S TRAIN!" and the line "Ihr trainiert beide:
  {sport}" below the text, where {sport} is the German name of each sport in which both people have
  level answers, joined with ", ". Given no common sport (or own level data unavailable), Then the line
  is not shown.
- **AC-8** (AC-5) — Given the deck load fails, Then the error view shows "Der Stapel konnte nicht
  geladen werden. Prüfe deine Verbindung." with the existing retry action.

### Requests tab
- **AC-9** (AC-3) — Given the requests screen, Then the title is "Anfragen" and the segments read
  "Erhalten" and "Gesendet".
- **AC-10** (AC-3) — Given 1 received request, Then the line "1 Person will mit dir trainieren. Sag zu,
  dann könnt ihr chatten." is shown; given N ≥ 2, Then "{N} Leute wollen mit dir trainieren. Sag zu,
  dann könnt ihr chatten."
- **AC-11** (AC-3) — Given a received request, Then the two buttons read "Zusagen" and "Nicht jetzt";
  "Zusagen" opens the match screen as before; "Nicht jetzt" hides the row as before.
- **AC-12** (AC-3) — Given no received request, Then "Gerade wartet keine Anfrage auf dich." is shown;
  given no sent request, Then "Du hast keine offene Anfrage."
- **AC-13** (AC-3) — Given sent requests, Then the count line reads "1 Anfrage von dir." or "{N}
  Anfragen von dir."; an unanswered request shows the label "Wartet auf Antwort", an accepted one
  "Zugesagt: ihr seid Trainingspartner".
- **AC-14** (AC-3) — Given a sent request, Then its action reads "Anfrage zurückziehen"; pressing it
  opens a confirm dialog titled "Anfrage zurückziehen?" with confirm button "Zurückziehen" and cancel
  "Abbrechen"; for an unanswered request the dialog text is "{name} kann danach wieder in deinem
  Swipe-Stapel auftauchen."; for an accepted one (already training partners) it is "Ihr seid dann keine
  Trainingspartner mehr. Der Chat mit {name} wird gelöscht. Ihr seht euch danach nicht mehr im
  Swipe-Stapel."
- **AC-15** (AC-3) — Given I confirm, Then the request is withdrawn as before and the toast "Anfrage
  zurückgezogen." is shown.
- **AC-16** (AC-5) — Given the requests load fails, Then "Die Anfragen konnten nicht geladen werden.
  Prüfe deine Verbindung." with the existing retry action is shown. Given the community feed load
  fails, Then "Die Beiträge konnten nicht geladen werden." with retry.

### Chats and chat
- **AC-17** (AC-4) — Given a new partnership without messages, Then the chat list row shows "Neuer
  Trainingspartner"; given no chats, Then "Noch keine Trainingspartner. Schick Anfragen und finde
  jemanden zum Trainieren." and the existing button "Zum Swipen".
- **AC-18** (AC-4) — Given an empty chat, Then "Plant euer erstes Training." is shown; given the chat
  menu, Then the end action reads "Partnerschaft beenden" and its confirmation "Partnerschaft beenden?
  Der Chat wird für euch beide gelöscht." with confirm "Ja, beenden".
- **AC-19** (AC-4) — Given a chat that no longer exists (404), Then "Dieser Chat ist nicht mehr
  verfügbar." is shown.

### Name "GymBro"
- **AC-20** (AC-5) — Given `de.json`, `app.json` and all `.ts`/`.tsx` files under `apps/mobile`, Then
  the string "GymBros" does not appear; the camera permission text reads "GymBro braucht die Kamera,
  damit du ein Trainingsfoto aufnehmen kannst." and the photos permission text "GymBro braucht Zugriff
  auf deine Fotos, damit du ein Profilbild und Trainingsfotos auswählen kannst."; the under-18 message
  reads "GymBro ist erst ab 18 Jahren." and the birth date hint "GymBro ist ab 18."
- **AC-21** (AC-5) — Given the app name shown by the system (`app.json` `name`), Then it is "GymBro"
  (unchanged) and the in-app `common.appName` text is "GymBro".

### Unchanged behaviour
- **AC-22** — Given all other screens and flows, Then behaviour is unchanged; the existing tests pass
  after text updates; `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile` exit 0; no
  hard-coded user-visible text is added.

## Edge cases
| Case | Expected |
|---|---|
| Long partner name in toast or dialog | Text wraps; toast still shows 3 s |
| N received requests = 0 with badge | Badge hidden as before |
| Both people asked each other at once | One match screen (existing behaviour); no toast |
| Match screen opened from the requests tab ("Zusagen") | Same shared-sport line rule (AC-7) |
| Partner has no level answers | Shared-sport line hidden (AC-7) |
| Name with `{`, `}` characters | Rendered literally (no interpolation injection; `escapeValue` stays off only for plain text, as today) |

## API calls used
Existing only: deck, swipe decisions, received/sent requests, matches, chat. No contract change. The
shared-sport line uses `MatchDetail.partner.ratings` and the own level answers from the existing
level-form endpoint (the sport ids present in both).

## Texts reference (wording table in `preview/notes.md`, DE verbatim)
`common.app`, `tabs.requests`, `deck.train`, `deck.skip`, `deck.more`, `deck.sent`, `deck.error`,
`req.title`, `req.received`, `req.sent`, `req.recvOne`, `req.recvMany`, `req.accept`, `req.notNow`,
`req.emptyRecv`, `req.emptySent`, `req.sentOne`, `req.sentMany`, `req.waiting`, `req.accepted`,
`req.withdraw`, `req.wTitle`, `req.wMatched`, `req.wYes`, `req.error`, `match.sport`, `chats.new`,
`chats.empty`, `chat.empty`, `chat.endConfirm`, `chat.gone`, `com.error`, `su.birthHint`. Unchanged but
used: `req.wOpen`, `chat.endYes`, `common.cancel`. Texts not in the table, taken from the preview:
toast "Anfrage zurückgezogen." (`Request withdrawn.`). `deck.more` ("Mehr zu {name}") is added as a key
but used by GB-049.

## Test notes
- Unit: `de.json` scan (AC-3, AC-20); icon-name scan (AC-2); tab config test (AC-1).
- Component (RNTL): deck card captions (AC-4), toast after request (AC-6), match line (AC-7: shared,
  none, several), requests screen states and dialog (AC-9 to AC-16), chat list/chat texts (AC-17 to
  AC-19). Existing tests are updated for the new texts.
- Source scan for "GymBros" over `apps/mobile` (AC-20).
