---
ticket_id: GB-049
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-044, GB-035]
status: approved
---

# GB-049 — Block a person from deck, profile, chat and posts; blocked list with unblock

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-4; AC-18 to
> AC-21), `design.md` §3.1, §3.2, §6.2 (blocks endpoints, `userId` additions), `preview/notes.md`
> (flow 3, wording `menu.*`, `block.*`, `blocked.*`; Kübra 2026-12-28: blocked list is Must),
> `preview/index.html` (`sheet`, `dlg-block`, `blocked` states). Accessibility is not a requirement
> (project override).

## Goal
A member can block a person from every place a stranger appears (deck card, profile detail, chat,
community post), sees at once that the person is gone everywhere, and can undo the block in the
blocked-people list in the settings.

## Context
- GB-035 adds `userId` to `MatchListItem.partner`, `MatchDetail.partner` and `FeedPost.author`;
  deck cards already carry a person id (swipe). `GET /v1/me` returns the own `userId`.
- GB-041 provides `IconButton`, `ActionSheet`, `ConfirmDialog`, `Toast`; GB-044 provides the settings
  row "Blockierte Personen" and the placeholder route `settings/blocked`, which this ticket fills.
- GB-050 adds the report entries to the same menus (report item first, block second). This ticket must
  build the "..." menus so that GB-050 only adds items.
- Blocking deletes the pair's chat and both swipe decisions on the server; hiding is done by the server
  (no client-side hide list). After block and unblock the app invalidates the cached `deck`, `likes`,
  `likes-received`, `matches` and `feed` data.
- The new fields and the blocks types (`userId` on partner and author, `BlockedPerson`/blocks list response)
  come from `@gymbro/shared` (added by GB-035, hence `depends_on`); the app defines no local copies.

## Scope
- Feature folder `features/blocks/`: `useBlockPerson`, `BlockedPeopleScreen`, API calls; exports through
  `features/blocks/index.ts`.
- "..." buttons (label "Mehr zu {name}") on the deck card and the profile detail; "..." in the chat
  header; "..." on each community post of another person ("Mehr zum Beitrag von {name}").

## Out of scope
- Report entries and the report screen (GB-050).
- Blocking from the requests list, the match screen, own posts, or a person's search.
- Notification of the blocked person (none by design); a "blocked by" list.
- Pagination controls beyond automatic loading of the next page.

## Acceptance criteria

### Menus
- **AC-1** (AC-18) — Given a deck card, Then a "..." button (label "Mehr zu {name}") is shown at its top
  right; pressing it opens an action sheet titled with the person's name and the items "{name}
  blockieren" (destructive) and "Abbrechen". The same holds on the profile detail opened from the deck
  or the requests list.
- **AC-2** (AC-18) — Given a chat, Then the "..." menu contains in this order: "Profil ansehen", "{name}
  blockieren" (destructive), "Partnerschaft beenden" (destructive) and "Abbrechen"; "Profil ansehen"
  and "Partnerschaft beenden" keep their existing behaviour.
- **AC-3** (AC-18) — Given a community post by another person, Then its header has the "..." button
  (label "Mehr zum Beitrag von {name}") that opens the action sheet with "{name} blockieren"
  (destructive) and "Abbrechen". Given my own post, Then no "..." button is shown (the author id equals
  my own `userId`).
- **AC-4** — Given the sheet is dismissed with "Abbrechen", Then nothing happens.

### Block
- **AC-5** (AC-18) — Given I choose "{name} blockieren", Then a confirm dialog opens with title "{name}
  blockieren?", text "Ihr seht euch nicht mehr: nicht im Swipe-Stapel, nicht in Anfragen, Chats oder
  der Community. Euer Chat wird gelöscht. {name} wird nicht benachrichtigt.", destructive button
  "Blockieren" and cancel "Abbrechen". "Abbrechen" sends nothing.
- **AC-6** (AC-18) — Given I confirm, Then exactly one `PUT /v1/me/blocks/{userId}` is sent; on `204`
  the toast "{name} blockiert." is shown and the cached deck, requests (sent and received), chats and
  feed are refetched so that the person no longer appears in any of them.
- **AC-7** (AC-18) — Given I blocked from the deck card, Then the next card shows; from a profile detail
  or the chat, Then the screen closes and the previous list is shown without the person; from a
  community post, Then the post (and all posts of that person) disappear from the feed.
- **AC-8** (AC-18) — Given the blocked person was my training partner, Then the chat is gone from the
  chat list and opening its old link shows "Dieser Chat ist nicht mehr verfügbar."
- **AC-9** (AC-21) — Given I already blocked or reported the person, Then blocking again succeeds
  without an error message (the server answers `204`).
- **AC-10** — Given the request fails, Then the dialog's result is an error message with the existing
  error mapping (network: "Keine Verbindung zum Server. Prüfe deine Verbindung und versuche es
  erneut."); nothing disappears; I can start again from the menu; double confirm sends one request
  while pending.
- **AC-11** — Given `404 NOT_FOUND` (the person no longer exists), Then the same error message as in
  AC-10 (generic) is shown and the lists are refetched.

### Blocked list
- **AC-12** (AC-19) — Given Settings > "Blockierte Personen", Then the screen shows the title
  "Blockierte Personen", the hint "Blockierte Personen siehst du nicht, und sie sehen dich nicht." and
  one row per blocked person (name, button "Entblocken"), newest block first, loaded with `GET
  /v1/me/blocks?limit=50`.
- **AC-13** (AC-20) — Given nobody is blocked, Then "Du hast niemanden blockiert." is shown instead of
  rows.
- **AC-14** (AC-19) — Given I press "Entblocken" on "Jonas", Then one `DELETE /v1/me/blocks/{userId}` is
  sent (no confirm dialog); on `204` the row disappears, the toast "Jonas ist nicht mehr blockiert." is
  shown, and the deck is refetched so that the person may appear again.
- **AC-15** (AC-19) — Given I unblocked a person who was my partner, Then the chat is not restored (the
  chat list stays without them).
- **AC-16** — Given more than 50 blocked people, Then the next page is loaded with the returned
  `nextCursor` when I scroll to the end, without duplicates.
- **AC-17** — Given the list cannot be loaded, Then the error view with retry is shown; given a loading
  state, Then the existing loading view; given the unblock request fails, Then the row stays and an
  error message is shown.
- **AC-18** (AC-21) — Given a person blocked me and I blocked them, Then each side's list shows only
  the people that side blocked (no information about being blocked is shown).

## Edge cases
| Case | Expected |
|---|---|
| Double tap on "Blockieren" | One request (AC-10) |
| Rate limit `429` (30 per hour) | Generic error message, nothing changes |
| Block while offline | Error, nothing hidden; no queued request |
| Block someone shown in two lists | All five caches refetched (AC-6) |
| Unblock the last person | Empty message appears (AC-13) |
| Person deleted their account | Row disappears at next fetch; the server drops the block |
| Person name very long | Wraps in sheet title, dialog, toast |
| Own `userId` unknown (me not loaded) | "..." on posts is hidden until it is known |

## API calls used
| Call | Request | Response | Errors handled |
|---|---|---|---|
| `PUT /v1/me/blocks/{userId}` | – | `204` (idempotent) | `400` (`CANNOT_BLOCK_SELF`, not reachable via UI), `404`, `429`, network |
| `DELETE /v1/me/blocks/{userId}` | – | `204` (also when not blocked) | `400`, `401`, network |
| `GET /v1/me/blocks?limit=50&cursor=` | – | `200 { items: [{ userId, displayName, blockedAt }], nextCursor }`, newest first | `400`, `401`, network |
| `GET /v1/me` | – | `userId` | existing |

## Texts reference (wording table, `preview/notes.md`)
`menu.block`, `menu.viewProfile`, `menu.endPartner`, `deck.more`, `com.menu`, `block.title`,
`block.text`, `block.yes`, `block.done`, `blocked.title`, `blocked.hint`, `blocked.unblock`,
`blocked.empty`, `blocked.done`, `common.cancel`, `common.network`, `chat.gone`. The row `st.optional`
(optional marker) is not built; the list is mandatory.

## Test notes
- RNTL with mocked API client, mocked `ActionSheetIOS`/`Alert`, mocked router. Cover AC-1 to AC-18;
  test names contain the AC id. Verify with query-cache assertions that the five caches are
  invalidated (AC-6, AC-14).
- Component-level tests for the menu composition so that GB-050 can add an item without changing
  these tests (items are provided as a list).
