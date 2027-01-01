# Plan: GB-042

> Written by the software-architect in the plan phase, next to `tasks.md`. App only; no API,
> contract, data model or library change.

## Approach
Text change first, plus the few UI changes the new texts need. Existing i18n keys are kept and only
get new values; keys are added or removed only where the UI changes. Internal names (`likes`,
`matches`, route `likes`) stay.

Five changes go beyond texts:

1. **Requests grid** (`features/swipe`): AC-11, AC-13 and AC-14 need visible button and status texts.
   The two-column grid stays (`design.md`: "wording ticket keeps the grid"), but status and actions
   move **below** the photo tile: `LikedTile` takes one `footer` node instead of `actions` and `badge`.
   Footer = `StatusPill` (sent only) and `Button`s stacked full width. Text buttons on the photo would
   clip at 320 dp or with larger fonts.
2. **Toast above the tab bar**: `show(text, { aboveTabBar: true })`. Both toasts of this ticket are on
   tab screens, and the kit's toast would cover the tab bar (knowledge `shared-ui-kit-pitfalls`).
   `TAB_BAR_HEIGHT` moves from the tab layout to `shared/theme/metrics.ts` (`size.tabBar.height`).
3. **Load-error texts**: `ErrorView` gets an optional `message`; without it, behaviour is unchanged.
4. **Shared-sport line**: pure function `sharedSports(partnerRatings, ownAssessments)` in
   `match-chat/model`; `MatchFoundScreen` reads own data with `useAssessments()`. Match by `sportId`
   (not discipline), no duplicates, partner order, name = `sportDisplay(id, null).fullName` (the sport's
   German label), joined with ", ". Open level (`null`) counts as an answer. While own data is loading
   or failed, the line is hidden and the screen does not wait for it.
5. **Deck captions**: `DecisionButtons` passes `caption` to both `RoundButton`s. The component is also
   used by `ProfileDetail`, which therefore gets the same captions. The row uses `minHeight` and
   top alignment; `ACTION_BAR_SPACE` in `ProfileDetail` grows to fit the captions.

### Text keys (values verbatim from the DE column of `preview/notes.md`)

| Key in `de.json` | Wording table key / source | |
|---|---|---|
| `common.appName` | `common.app` | changed |
| `fieldErrors.birthDate.UNDERAGE` | spec AC-20 | changed |
| `account.signUp.birthDateHint` | `su.birthHint` | changed |
| `tabs.likes`, `likes.title` | `tabs.requests`, `req.title` | changed |
| `swipe.like` | `"{{name}}: Lass uns trainieren"` (accessible name) | changed |
| `swipe.likeCaption`, `swipe.skipCaption` | `deck.train`, `deck.skip` | new |
| `swipe.likedStamp`, `swipe.tutorial.likeTitle` | "Lass uns trainieren" | changed |
| `swipe.sent`, `swipe.loadError` | `deck.sent`, `deck.error` | new |
| `likes.received.segment`, `likes.sent.segment` | `req.received`, `req.sent` | changed |
| `likes.received.wants_one` / `_other` | rest of `req.recvOne` / `recvMany` after the count | changed |
| `likes.received.likeBack`, `.skip`, `.empty` | `req.accept`, `req.notNow`, `req.emptyRecv` | changed |
| `likes.received.likeBackOf`, `.skipOf`, `likes.withdrawOf` | unused after change 1 | removed |
| `likes.sent.count_one` / `_other` | "1 Anfrage" / "{{count}} Anfragen" | changed |
| `likes.sent.liked` → `likes.sent.fromYou` | " von dir." | renamed |
| `likes.empty`, `likes.matched` | `req.emptySent`, `req.accepted` | changed |
| `likes.waiting`, `likes.withdrawDone`, `likes.loadError` | `req.waiting`, "Anfrage zurückgezogen.", `req.error` | new |
| `likes.withdraw`, `.withdrawTitle`, `.withdrawYes`, `.confirmMatched` | `req.withdraw`, `req.wTitle`, `req.wYes`, `req.wMatched` | changed |
| `match.found.sport` | `match.sport` as `{{sport}}` | new |
| `match.list.newMatch`, `match.list.empty` | `chats.new`, `chats.empty` | changed |
| `match.chat.empty`, `.gone` | `chat.empty`, `chat.gone` | changed |
| `match.chat.unmatch` | "Partnerschaft beenden" (button and dialog title) | changed |
| `match.chat.unmatchConfirm` | `chat.endConfirm` | changed |
| `community.loadError` | `com.error` | new |

## Reused
- `RoundButton` `caption`, `useToast`, `StatusPill`, `Button`, `StateView` / `ErrorView` (GB-041).
- `useAssessments`, `sportDisplay` from `@/features/level-form` (public index).
- Existing plural keys and `CountLine` (count highlighted + rest), so the count lines need no new code.
- `useConfirmWithdraw` / `useEndMatch` keep their `Alert` dialogs; only texts change (spec).
- Knowledge: `docs/shared/knowledge/shared-ui-kit-pitfalls.md`, `clan-run-evidence.md`.

## Changes
All paths under `apps/mobile/`.

- `src/shared/i18n/locales/de.json` — table above.
- `app.json` — camera and photos permission texts (AC-20).
- `src/shared/ui/atoms/Logo.tsx` — accessible name from `t("common.appName")`.
- `src/app/(tabs)/_layout.tsx` — `barbell-outline` / `barbell`; tab bar height from theme; comment.
- `src/shared/theme/metrics.ts` — `size.tabBar.height = 66`.
- `src/shared/ui/organisms/ToastProvider.tsx`, `Toast.tsx` — `aboveTabBar` option.
- `src/shared/ui/organisms/ErrorView.tsx` — optional `message`.
- `src/features/swipe/components/DecisionButtons.tsx`, `ProfileDetail.tsx` — captions and spacing.
- `src/features/swipe/components/SwipeableCard.tsx` — stamp `textTransform: "uppercase"`, wraps inside
  the card (`maxWidth`).
- `src/features/swipe/hooks/useDeck.ts` — toast when `decision === "like"` and `match === null`.
- `src/features/swipe/screens/DeckScreen.tsx` — `ErrorView message`.
- `src/features/swipe/components/LikedTile.tsx`, `ReceivedLikesList.tsx`, `LikesList.tsx` — change 1.
- `src/features/swipe/hooks/useLikes.ts` — toast on successful withdraw (`onSuccess` of the hook, so it
  fires even if the list is already gone).
- `src/features/swipe/screens/ReceivedLikesView.tsx`, `SentLikesView.tsx` — `ErrorView message`,
  renamed key, comments.
- `src/features/training-posts/screens/CommunityScreen.tsx` — `ErrorView message`.
- `src/features/match-chat/model/shared-sports.ts` (new), `screens/MatchFoundScreen.tsx` — change 4.

No code change for the chat list, chat and chat menu: texts only.

## Test strategy
Feature ticket; every task ships its tests, named with the AC id. No a11y tests (project override).

- **Unit:** `sharedSports`; `de.json` scan (AC-3); "GymBros" scan over `de.json`, `app.json` and all
  `.ts`/`.tsx` (skip `node_modules`, `dist`, `.expo`) (AC-20, AC-21); icon scan over `src` (AC-2). The
  scans build the forbidden word by concatenation, because the test files are scanned too. The icon
  scan must not flag the sport id `fitness`: check icon props and `*-outline` literals only.
- **Component (RNTL):** captions, toast (sent / not sent on match), match line, requests states and
  dialog, withdraw toast, chat list and chat texts, three load errors, tab config.
- The tab test lives in `apps/mobile/test/` (a test file under `src/app/` would become a route); it
  mocks `Tabs` from `expo-router`, `useChatSummary` and `useReceivedLikes`.
- Components that call `useToast` need `ToastProvider` inside `SafeAreaProvider` with `initialMetrics`.
- Gate: `npm run lint -w @gymbro/mobile`, `npm test -w @gymbro/mobile` (after `npm run build:shared`).

## Decisions
- No ADR: all choices are local to this ticket.

## Risks / open questions
- **The logo images still say "GYMBROS"** (`assets/logo.jpeg`, `assets/icon.png`, most likely
  `adaptive-icon.png`): visible on splash, app icon, sign-in and the deck's filter bar. This ticket
  cannot fix it (the styleguide allows only Kübra's own logo, unchanged) and AC-20 covers text only.
  Store screenshots taken with it would contradict the store name "GymBro" (`discovery.md` P3).
  **Recommendation:** Kübra supplies new "GYMBRO" files in the same sizes before the screenshots, as a
  small follow-up ticket.
- **Grid instead of the preview's `RequestRow` list:** the approved preview draws list rows; `design.md`
  allows keeping the grid. Switching to rows would be a separate layout ticket.
- The accessible names "X zurück liken" / "X ausblenden" disappear; the buttons are now named by their
  visible text. Accepted under the project override.
- Accepting a request whose sender withdrew it meanwhile creates a new request with no toast (the
  spec asks for the toast on the deck only).
- "Lass uns trainieren" is much longer than "LET'S TRAIN": check stamp and tutorial title on a narrow
  device; wrapping is acceptable.
- `docs/architecture.md` and `docs/styleguide.md` still name the product "GymBros" in their headers; no
  structural change, so not edited here (for the knowledge phase).
