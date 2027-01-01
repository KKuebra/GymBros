---
passed: 569
failed: 0
---

# Test report: GB-042

> Written by the tester in the test phase. `failed > 0` sends the ticket back
> to the developer.

## Result
Passed: AC-1 to AC-22 are covered by passing tests or command runs; nothing was checked on a device.

## Run evidence
Tested: commit `0b09d95` plus the tester's new tests (uncommitted). Run on the host with
**Node 25.8.2** (the project requires Node 26) after `npm ci` and `npm run build:shared`. The Docker
run was refused by the permissions of this session.

| Command | Result |
|---|---|
| `npm test -w @gymbro/mobile`, before the new tests | 68 suites, 520 tests passed |
| `npm test -w @gymbro/mobile`, with the new tests | 71 suites, 569 tests passed |
| `npm run lint -w @gymbro/mobile` | no findings, exit 0 |
| `npm test -w @gymbro/api` (unit) | 39 suites, 307 tests passed |
| `npm run lint -w @gymbro/api` | 1 error, see note 1 |
| `npm test -w @gymbro/shared` | 12 passed, 1 failed, see note 2 |
| `npm run lint -w @gymbro/shared` | no findings |

`passed` counts the mobile tests. Notes 1 and 2 are outside this ticket and are not counted.

## Acceptance criteria
Paths relative to `apps/mobile/`. `swipe/`, `match/` and `posts/` stand for
`src/features/{swipe,match-chat,training-posts}/__tests__/`.

| AC | Test | Result |
|---|---|---|
| AC-1 | `test/tabs.test.tsx` (labels, both icons, badge) | pass |
| AC-2 | `test/icon-names.test.ts` | pass |
| AC-3 | `test/wording.test.ts` | pass |
| AC-4 | `swipe/DeckScreen.test.tsx`; `swipe/DeckSwipe.test.tsx` (left/right order) | pass |
| AC-5 | `swipe/SwipeableCard.test.tsx`, `swipe/SwipeTutorial.test.tsx`; `test/wording-table.test.ts` | pass |
| AC-6 | `swipe/DeckScreen.test.tsx` (button); `swipe/DeckSwipe.test.tsx` (swipe right and left) | pass |
| AC-7 | `swipe/DeckScreen.test.tsx`; `match/MatchFoundScreen.test.tsx`; `match/shared-sports.test.ts` | pass |
| AC-8 | `swipe/DeckScreen.test.tsx` | pass |
| AC-9 | `swipe/LikesScreen.test.tsx` | pass |
| AC-10 | `swipe/ReceivedLikesList.test.tsx` | pass |
| AC-11 | `swipe/LikesScreen.test.tsx`, `swipe/ReceivedLikesList.test.tsx`, `swipe/LikesEdgeCases.test.tsx` | pass |
| AC-12 | `swipe/LikesScreen.test.tsx` | pass |
| AC-13 | `swipe/LikesList.test.tsx` | pass |
| AC-14 | `swipe/LikesScreen.test.tsx`, `swipe/LikesEdgeCases.test.tsx` (accepted request: title, buttons) | pass |
| AC-15 | `swipe/LikesScreen.test.tsx`, `swipe/LikesEdgeCases.test.tsx` (DELETE call) | pass |
| AC-16 | `swipe/LikesScreen.test.tsx`, `posts/CommunityScreen.test.tsx` | pass |
| AC-17 | `match/chat-texts.test.tsx` | pass |
| AC-18 | `match/chat-texts.test.tsx` | pass |
| AC-19 | `match/chat-texts.test.tsx` | pass |
| AC-20 | `test/app-name.test.ts` | pass |
| AC-21 | `test/app-name.test.ts` | pass |
| AC-22 | mobile test and lint runs above; diff read for hard-coded texts | pass |

New tests: `test/wording-table.test.ts` (approved DE texts verbatim), `swipe/DeckSwipe.test.tsx`,
`swipe/LikesEdgeCases.test.tsx`, one case in `match/MatchFoundScreen.test.tsx`.

## Coverage
- Function and edge cases:

  | Spec edge case | Evidence |
  |---|---|
  | Long partner name in toast or dialog | full text, no line limit on the toast; visual wrapping not checked |
  | 3 s toast | existing `Toast.test.tsx` |
  | Badge hidden at 0 requests | `test/tabs.test.tsx` |
  | Both asked each other: match screen, no toast | `DeckScreen.test.tsx` (AC-7) |
  | Same sport line from "Zusagen" | same screen as from the deck; navigation and line tested separately |
  | Partner without level answers | `MatchFoundScreen.test.tsx`, `shared-sports.test.ts` |
  | `{` `}` in names | toast and dialog render literally, including `{{count}}` and `$t(...)` |

  Also checked: double tap on the deck button and on "Zusagen" sends one request; a swipe that fails
  offline shows the connection error and no "sent" toast; a failed withdraw shows no success toast.
- Regression: mobile and API unit tests pass. API integration tests were **not run** (no database;
  the ticket changes no API code).
- Integration / E2E: screen tests with a mocked API client. No Maestro setup exists in the project,
  so no E2E flow was run. I propose adding Maestro for the flow deck → request → match → chat.
- Accessibility (frontend): not tested, not a requirement (project override of 2026-12-14).
  `docs/accessibility.md` was not updated for the same reason.
- Basic security: the ticket adds no input, endpoint or log call. The new toasts show only the
  partner's display name. Authorisation is unchanged and was not re-tested.

## Failures
- none

## Notes (not counted)
1. `npm run lint -w @gymbro/api` fails: `apps/api/src/modules/auth/__tests__/auth.service.spec.ts:6`,
   unused import `UserCredentials`. The file is not changed by this branch. Fix: remove the import.
2. `npm test -w @gymbro/shared` fails: `constants.spec.ts` "stays unchanged until GB-033" expects
   `2026-12-draft`, the constant is `2027-01`. Neither is changed by this branch; the test is outdated
   since GB-033. Fix: remove it or assert `2027-01`.
3. Logo, icon and splash images still show "GYMBROS" (known from plan and review). New files are
   needed before the store screenshots.
4. From code reading: the chat screen shows "Dieser Chat ist nicht mehr verfügbar." for every load
   error of the match, also when offline. The behaviour is older than this ticket (only the text
   changed) and AC-19 covers only 404.
5. `npm ci` reports 32 vulnerabilities (21 moderate, 11 high). This branch does not change
   `package-lock.json`.

## Manual checks still open (device or simulator)
- Toast sits above the tab bar on deck and requests screens.
- Deck captions and the longer stamp "LASS UNS TRAINIEREN" on a 320 dp wide screen; tutorial title.
- Requests grid: status pill and both buttons fit into the narrow tile.
- Long partner names wrap in the toast and in the native withdraw dialog.
- Camera and photo permission texts in a new native build.
