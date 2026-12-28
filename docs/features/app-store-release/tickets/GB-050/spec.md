---
ticket_id: GB-050
feature: app-store-release
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-049, GB-036]
status: approved
---

# GB-050 — Report flows: person, post, message, chat

> Gate 3. Written by the requirements-engineer on 2026-12-28. Sources: `story.md` (US-2; AC-7 to AC-10,
> AC-13 confirmation text, AC-14), `design.md` §3.2, §3.3, §6.1, §6.2 (`POST /v1/reports`, `Message.
> hidden`), `preview/notes.md` (flow 2, wording `menu.*`, `report.*`, `chat.tapHint`; Kübra 2026-12-28:
> long press with hint, last 10 messages as evidence), `preview/index.html` (`report` states: default,
> selected, sending, error, success). Accessibility is not a requirement (project override).

## Goal
A member can report a person, a training post, a single chat message or a whole chat in a few steps,
sees at once that the item is hidden for them, is told it is reviewed within 24 hours (and that chat
evidence is attached), and can block the person in the same place. A failed send keeps the input and
retrying creates one report.

## Context
- `POST /v1/reports {clientReportId, type, targetId, reason, comment?}` → `201 { reportId }`, replay
  with the same body `200 { reportId }`. `type` `user | post | message | chat`; `targetId` = userId /
  postId / messageId / matchId. Reasons: `harassment`, `sexual`, `spam_fake`, `underage`, `other`.
  `comment` ≤ 300 characters, blank = none. Errors: `400` (`type`, `reason`, `comment` `TOO_LONG`,
  `targetId`), `404 NOT_FOUND`, `409 IDEMPOTENCY_CONFLICT`, `429` (20 per hour).
- The server hides the subject for the reporter at once; a reported message comes back as `{ hidden:
  true, body: "" }` (`Message.hidden`). The app keeps no hide list; it invalidates `deck`, `likes`,
  `likes-received`, `matches`, `feed` and the open chat after a successful report.
- GB-049 built the "..." menus (deck card, profile detail, chat, post) and `useBlockPerson`; this
  ticket adds the report items and the long press.
- Report screen route: modal `report` with params `type`, `id`, `name` and `userId` (design §3.2,
  §19 F2): `userId` is the person behind the subject, used for "also block" (for `user` equal to `id`;
  `post` the author, `message` the sender, `chat` the partner). The ids are already in the responses
  (GB-035); no API change.
- The types `ReportRequest`, `ReportResponse`, `ReportType`, `ReportReason`, `REPORT_COMMENT_MAX`,
  `Message.hidden` and `MatchListItem.lastMessage.hidden` come from `@gymbro/shared` (added by GB-027
  and GB-036, hence `depends_on`); the app defines no local copies.

## Scope
- `features/reports/`: `ReportScreen`, `ReportForm`, `ReportConfirmation`, `useSubmitReport`,
  `reportHref(subject)` (exported through `features/reports/index.ts`), API call.
- Menu items: "Person melden" on deck card and profile detail, "Beitrag melden" on posts of others,
  "Chat melden" in the chat menu, "Nachricht melden" through long press on a partner message.
- Hint line below the messages; placeholder row for hidden messages; placeholder text as preview in the chat list when the last message is hidden.

## Out of scope
- Moderation, decisions, emails to the operator (backend, GB-037); showing report status to the
  reporter; reporting from the requests list, own content, or profile photos separately.
- Editing or withdrawing a report; a report history screen.
- Free-form evidence upload (screenshots, photos).

## Acceptance criteria

### Entry points
- **AC-1** (AC-7) — Given the "..." sheet on a deck card or a profile detail, Then "Person melden" is the
  first item, before "{name} blockieren"; pressing it opens the report screen with `type=user`.
- **AC-2** (AC-7) — Given the "..." sheet on a post of another person, Then "Beitrag melden" is the first
  item (`type=post`, `id` = post id, `userId` = author).
- **AC-3** (AC-7) — Given the chat "..." menu, Then the order is "Profil ansehen", "Chat melden",
  "{name} blockieren", "Partnerschaft beenden", "Abbrechen"; "Chat melden" opens the report screen with
  `type=chat`, `id` = match id.
- **AC-4** (AC-7) — Given a message from the other person, When I long-press it, Then an action sheet
  with the items "Nachricht melden" (first) and "{name} blockieren" opens; "Nachricht melden" opens the
  report screen with `type=message`, `id` = message id.
- **AC-5** (AC-7) — Given my own message, or a hidden-message placeholder, When I long-press it, Then
  nothing opens.
- **AC-6** (AC-7) — Given a chat in which the other person has written at least one message, Then one
  hint line is shown below the messages (above the composer): "Halte eine Nachricht der anderen Person
  gedrückt, um sie zu melden." (EN: "Press and hold a message from the other person to report it."); in
  a chat without partner messages the line is not shown.

### Report screen
- **AC-7** (AC-8) — Given the report screen, Then it shows the title by type ("Person melden", "Beitrag
  melden", "Nachricht melden", "Chat melden"), the heading "Was ist das Problem?", the line "Deine
  Meldung ist vertraulich. {name} erfährt nicht, dass du sie gemeldet hast.", the group "Grund" with
  five single-choice options in this order: "Belästigung, Beleidigung oder Drohung", "Sexuelle oder
  anzügliche Inhalte", "Spam, Werbung oder Fake-Profil", "Scheint unter 18 zu sein", "Etwas anderes";
  none is selected; the optional multi-line field "Kommentar" with the marker "(optional)", the hint
  "Was ist passiert? Höchstens 300 Zeichen." and the counter "0 von 300 Zeichen"; and the button
  "Meldung senden".
- **AC-8** (AC-8) — Given no reason is selected, Then "Meldung senden" is disabled and the text "Wähle
  zuerst einen Grund." is shown; given I select a reason, Then the text disappears and the button is
  enabled.
- **AC-9** (AC-8) — Given I type in the comment, Then the counter reads "{n} von 300 Zeichen" (n = Unicode
  code points); input beyond 300 code points is not accepted.
- **AC-10** (AC-8) — Given reason "Belästigung, Beleidigung oder Drohung" and comment "  Hat mich
  beleidigt.  ", When I press "Meldung senden", Then one `POST /v1/reports` is sent with `clientReportId`
  (a UUID), `type`, `targetId` = `id`, `reason: "harassment"`, `comment: "Hat mich beleidigt."`
  (trimmed); given a blank comment, Then `comment` is omitted. The mapping of the options is
  `harassment`, `sexual`, `spam_fake`, `underage`, `other`.
- **AC-11** — Given the request is pending, Then the button shows "Wird gesendet …", is not pressable
  and all fields are disabled.

### Confirmation (AC-9, AC-10, AC-13)
- **AC-12** (AC-9) — Given `201` (or `200` for a replay), Then the confirmation shows the title "Danke
  für deine Meldung", the text "Wir schauen sie uns innerhalb von 24 Stunden an.", and the line by type:
  user "{name} wird dir nicht mehr angezeigt."; post "Der Beitrag ist für dich ausgeblendet."; message
  "Die Nachricht ist für dich ausgeblendet."; chat "Der Chat mit {name} ist für dich ausgeblendet."
- **AC-13** (AC-13) — Given type `chat`, Then the confirmation also says "Die letzten 10 Nachrichten
  dieses Chats werden mitgeschickt. Nur wir sehen sie."; given type `message`, Then "Die gemeldete
  Nachricht wird mitgeschickt. Nur wir sehen sie." (EN texts below); for `user` and `post` no evidence
  line is shown.
- **AC-14** (AC-9) — Given the confirmation, Then the button "{name} auch blockieren" is shown for every
  type (name = the person); pressing it runs the block flow of GB-049 (dialog "{name} blockieren?" →
  `PUT /v1/me/blocks/{userId}` → toast "{name} blockiert.") using `userId`; afterwards the flow ends as
  in AC-15. If blocking fails the error message of GB-049 is shown and the confirmation stays.
- **AC-15** (AC-10) — Given I press "Fertig", Then the modal closes and the app shows a screen without
  the hidden item: report of a person from the deck or profile detail → the deck (next card); report of
  a chat → the chat list; report of a post → the community feed; report of a message → the same chat
  where the message is now replaced (AC-17). The cached deck, requests, chats, feed and the open chat
  are refetched before or when the screen is shown.
- **AC-16** (AC-10) — Given the reported person was my chat partner or the post author, Then after
  AC-15 they appear nowhere in deck, requests, chats or community (server-side hiding; test with mocked
  refetch responses).
- **AC-17** (AC-10) — Given a message with `hidden: true`, Then the chat shows a dashed placeholder line
  "Gemeldete Nachricht ausgeblendet." in place of the bubble, no text and no timestamp of the original,
  and the rest of the conversation is unchanged.
- **AC-26** (AC-10, design §19 B5) — Given a chat in the chat list whose `lastMessage.hidden` is `true`
  (`bodyPreview` is `""`), Then the row shows the preview text "Gemeldete Nachricht ausgeblendet." (EN:
  "Reported message hidden.") instead of an empty preview; given `lastMessage.hidden` is `false`, Then
  the row shows `bodyPreview` as before.

### Failure and repeat (AC-14)
- **AC-18** (AC-14) — Given the request fails with a network error, `5xx` or `429`, Then the banner "Die
  Meldung wurde nicht gesendet. Deine Eingaben sind noch da. Bitte versuche es noch einmal." is shown,
  reason and comment are kept, and the same button sends again.
- **AC-19** (AC-14) — Given a retry with unchanged reason and comment, Then the retry carries the same
  `clientReportId` as the first attempt.
- **AC-20** (AC-14) — Given I change the reason or the comment after a failed attempt, Then the next
  send uses a new `clientReportId` (the changed input is a new report; no `409 IDEMPOTENCY_CONFLICT`).
- **AC-21** (AC-14) — Given the same input is sent twice quickly (double press), Then only one request
  is sent while pending.
- **AC-22** — Given `404 NOT_FOUND` (item deleted or no longer accessible), Then the text "Das ist nicht
  mehr verfügbar. Es wurde nichts gemeldet." is shown with the button "Fertig" (no retry button).
- **AC-23** — Given `400`, Then the generic error text of the app is shown (the client does not send
  invalid values; the case is defensive).

### Repeat reports (edge)
- **AC-24** — Given I report the same person twice, Then both succeed without an error message (the
  server answers `201` each time with a new `clientReportId`).
- **AC-25** — Given I reported a person and then block them, or blocked and then report, Then both
  succeed without an error.

## Edge cases
| Case | Expected |
|---|---|
| Chat with fewer than 10 messages / only the partner's | Report possible; the confirmation text is unchanged ("letzten 10" is an upper bound; see texts note) |
| Empty chat reported | Report possible (server attaches no evidence) |
| Report screen opened and app killed | Input lost; nothing sent |
| Comment with emoji | Counts as one code point per emoji (AC-9) |
| Comment pasted with 500 characters | First 300 kept (AC-9) |
| Offline | Banner (AC-18) |
| Long name in title or button | Wraps |
| Back/close before sending | No request; nothing hidden |
| Reporting my own content or myself | No entry point exists (AC-5, GB-049 AC-3) |

## API calls used
| Call | Request | Response | Errors handled |
|---|---|---|---|
| `POST /v1/reports` | `{ clientReportId: uuid, type, targetId, reason, comment? }` | `201 { reportId }` / replay `200 { reportId }` | `400` generic, `404`, `409` (not expected), `429`, network |
| `PUT /v1/me/blocks/{userId}` | – | `204` | as GB-049 |
| `GET` deck, requests, matches, feed, chat messages | – | `Message.hidden` | existing |

## Texts reference (wording table, `preview/notes.md`)
`menu.reportUser`, `menu.reportPost`, `menu.reportMsg`, `menu.reportChat`, `menu.block`,
`menu.viewProfile`, `menu.endPartner`, `report.*` (all rows incl. `report.hide.*`, `report.alsoBlock`,
`report.msgHidden`), `common.optional`, `common.done`. The chat-list preview for a hidden last message
uses the same text as `report.msgHidden` ("Gemeldete Nachricht ausgeblendet." / "Reported message
hidden."). Differences from the table and new texts, drafted
for Kübra's review:

| Key | DE | EN |
|---|---|---|
| `chat.tapHint` (replaced) | Halte eine Nachricht der anderen Person gedrückt, um sie zu melden. | Press and hold a message from the other person to report it. |
| `report.evidence.chat` | Die letzten 10 Nachrichten dieses Chats werden mitgeschickt. Nur wir sehen sie. | The last 10 messages of this chat are attached. Only we can see them. |
| `report.evidence.message` | Die gemeldete Nachricht wird mitgeschickt. Nur wir sehen sie. | The reported message is attached. Only we can see it. |
| `report.gone` | Das ist nicht mehr verfügbar. Es wurde nichts gemeldet. | This is no longer available. Nothing was reported. |

The table text `chat.tapHint` ("Tippe auf eine Nachricht ...") contradicts Kübra's decision (long
press) and is replaced by the text above.

## Test notes
- RNTL with mocked API client, mocked `ActionSheetIOS`/`Alert`, fake `crypto` UUID generator injected
  so ids can be compared (AC-19, AC-20). Cover AC-1 to AC-26; test names contain the AC id.
- Long press: `fireEvent(bubble, "longPress")` on partner, own and hidden messages (AC-4, AC-5, AC-17).
- Query-cache assertions for the invalidation list (AC-15).
