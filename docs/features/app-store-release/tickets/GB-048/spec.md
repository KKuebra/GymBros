---
ticket_id: GB-048
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-043, GB-027]
status: approved
---

# GB-048 — Empty deck states with invite, reload and change gym

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-12; AC-44 deck
> part, AC-52, AC-53), `design.md` §3.2, §7 (`InviteEmptyState`), `preview/notes.md` (flow 7, wording
> `deck.*`, UX question 6 = neutral share text), `preview/index.html` (`deck` states `empty-few`,
> `empty-pending`, `empty-done`, `share`). Accessibility is not a requirement (project override).

## Goal
A member who is one of the first at the gym, whose gym is waiting for approval, or who has seen
everyone is told plainly that it is quiet, and can invite friends through the system share sheet,
reload the deck or change the gym.

## Context
- Today `EmptyDeck` shows one text per reason (`NO_ONE_IN_SCOPE`, `ALL_DECIDED`, `NO_ONE_FITS_FILTER`)
  and a reload button. The deck response carries the reason; the membership (gym name, `status`,
  Wellpass) comes from `GET /v1/me/gym-membership`.
- The gym membership types (`Gym` with `status`, `countryCode`) come from `@gymbro/shared` (added by
  GB-027, hence `depends_on`); no local copies.
- Sharing uses React Native `Share.share` (no new package). The store link is optional
  (`EXPO_PUBLIC_STORE_URL`, GB-043); Kübra provides it later (B-16).
- "Studio ändern" opens the existing gym-change route (`edit/gym`, GB-046 search).
- Preview decision: primary action on the "few" and "pending" states is "Freunde einladen"; on "all
  seen" it is "Neu laden". Deviation from the preview, following story AC-52: "Studio ändern" is
  offered in all three states.

## Scope
- `InviteEmptyState` (variant of `StateView` with the share action) and its use in the deck for the
  three states; share message with and without link; the unchanged `NO_ONE_FITS_FILTER` state.

## Out of scope
- Deep links or referral tracking in the invite; contacts access; invite from other screens.
- Changes to deck ordering or the empty-reason computation (backend).
- The filter-empty state `NO_ONE_FITS_FILTER` (stays as is).

## Acceptance criteria

### State selection
- **AC-1** (AC-52) — Given the deck is empty with reason `NO_ONE_IN_SCOPE` and my gym is `active`, Then
  the "quiet" state is shown: title "Noch wenig los bei {gym}", text "Du bist eine der ersten Personen
  hier. Sobald mehr Mitglieder dabei sind, siehst du sie hier. Mit Freunden aus dem Studio geht es
  schneller.", primary button "Freunde einladen", secondary button "Neu laden", link "Studio ändern".
- **AC-2** (AC-44 deck) — Given my gym has `status: "pending"` and the deck is empty (reason
  `NO_ONE_IN_SCOPE` or `ALL_DECIDED`), Then the "pending" state is shown instead: title "Dein Studio
  wartet auf Freigabe", text "Bis wir {gym} freigegeben haben, siehst nur du es. Danach finden dich
  andere Mitglieder. Lade schon mal Freunde ein.", primary "Freunde einladen", secondary "Neu laden",
  link "Studio ändern".
- **AC-3** (AC-52) — Given the reason `ALL_DECIDED` and an `active` gym, Then the "all seen" state is
  shown: title "Du hast alle gesehen. Schau später wieder vorbei.", primary button "Neu laden",
  secondary "Freunde einladen", link "Studio ändern".
- **AC-4** — Given the reason `NO_ONE_FITS_FILTER`, Then the existing filter-empty state is shown
  unchanged (no invite).
- **AC-5** (AC-52) — Given the user uses Wellpass (no gym), Then `{gym}` in titles, texts and the share
  message is "Wellpass".
- **AC-6** — Given the membership is still loading, Then the existing loading state is shown, not an
  empty state with an empty gym name.
- **AC-7** — Given a gym name with 80 characters or Thai script, Then it is shown fully in the title
  and wraps (no fixed height).

### Actions
- **AC-8** (AC-52) — Given I press "Freunde einladen" with the store link set to
  `https://apps.apple.com/de/app/gymbro/id123`, Then `Share.share` is called once with the message "Ich
  suche Trainingspartner bei Tiger Muay Thai. Komm zu GymBro: https://apps.apple.com/de/app/gymbro/
  id123" (gym name substituted; English: "I am looking for training partners at Tiger Muay Thai. Join
  me on GymBro: <link>") and the share title "Teilen".
- **AC-9** (AC-53) — Given no store link is configured, When I press "Freunde einladen", Then the
  message is "Ich suche Trainingspartner bei Tiger Muay Thai. Komm zu GymBro." (EN: "I am looking for
  training partners at Tiger Muay Thai. Join me on GymBro.") without a link and without a dangling
  "undefined" or colon.
- **AC-10** — Given the invite message in either language, Then it contains none of the words "Match",
  "Date", "Like", "dating".
- **AC-11** — Given the share sheet is dismissed or `Share.share` rejects, Then no error message is
  shown and the empty state stays unchanged; a second press opens it again (no double open while the
  first call is pending).
- **AC-12** (AC-52) — Given I press "Neu laden", Then the deck is refetched once; while pending the
  button is busy; the state updates to the new result (a card, or an empty state).
- **AC-13** (AC-52) — Given I press "Studio ändern", Then the gym-change screen (`edit/gym`) opens;
  after saving a gym there, the deck is refetched and shows the state of the new gym.
- **AC-14** (AC-44 deck) — Given the pending gym gets approved and I press "Neu laden", Then the
  membership is refetched as well and the "quiet" state replaces the "pending" state (or a card appears).

## Edge cases
| Case | Expected |
|---|---|
| Deck error (not empty) | Existing error view with retry (GB-042 text), no invite |
| Offline during reload | Error view with retry; invite still works (no network needed) |
| Share target app rejects the text | Not our concern; no message |
| Deck becomes non-empty after a reload | Card shown, invite state gone |
| English device | EN column of the wording table; `deck.shareMsg` EN as in AC-8 |
| Store link configured but malformed | Rejected at app start by the config check (GB-043 AC-17); the app never builds a message with a bad link |

## API calls used
Existing: `GET /v1/deck` (empty reason), `GET /v1/me/gym-membership` (gym name, `status`,
Wellpass). No new call.

## Texts reference (wording table, `preview/notes.md`)
`deck.fewTitle`, `deck.fewText`, `deck.pendingTitle`, `deck.pendingText`, `deck.invite`,
`deck.shareTitle`, `deck.shareMsg`, `deck.done`, `deck.refresh`, `deck.changeGym`. Not in the table,
drafted for Kübra's review: `deck.shareMsgNoLink` DE "Ich suche Trainingspartner bei {gym}. Komm zu
GymBro." / EN "I am looking for training partners at {gym}. Join me on GymBro."; the Wellpass name
"Wellpass" is the existing text of "Studio: Wellpass" without prefix. The preview row `deck.shareNote`
describes the preview mock and is not built.

## Test notes
- RNTL: state selection matrix (reason x gym status x Wellpass) as a table test (AC-1 to AC-5), mocked
  `Share.share` (AC-8 to AC-11), mocked API client for reload and gym-change flows (AC-12 to AC-14).
- Words check for AC-10 over both language messages.
