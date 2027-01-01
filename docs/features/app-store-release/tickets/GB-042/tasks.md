# Tasks: GB-042

Ordered, each independently testable. Every task ships with its tests and updates the existing tests it
breaks. Texts: key table in `plan.md`, values verbatim from `preview/notes.md`. Paths under
`apps/mobile/`.

## T1 — Name "GymBro"
- **Files**: `src/shared/i18n/locales/de.json` (`common.appName`, `UNDERAGE`, `birthDateHint`),
  `app.json`, `src/shared/ui/atoms/Logo.tsx`
- **Tests**: `test/app-name.test.ts` (scan and exact texts, AC-20, AC-21); update
  `src/shared/i18n/__tests__/i18n.test.ts`, `src/features/account/__tests__/BirthDateField.test.tsx`
- **Depends on**: none

## T2 — Tab "Anfragen" with barbell icon
- **Files**: `src/app/(tabs)/_layout.tsx`, `src/shared/theme/metrics.ts`, `de.json` (`tabs.likes`)
- **Tests**: `test/tabs.test.tsx` (five labels, both icons, badge count, no badge at 0; AC-1);
  `test/icon-names.test.ts` (AC-2)
- **Depends on**: none

## T3 — Kit: toast above the tab bar, custom load-error message
- **Files**: `src/shared/ui/organisms/ToastProvider.tsx`, `Toast.tsx`, `ErrorView.tsx`
- **Tests**: `src/shared/ui/__tests__/Toast.test.tsx` (offset with and without `aboveTabBar`),
  `ErrorView.test.tsx` (custom and default message, retry)
- **Depends on**: T2

## T4 — Deck: captions, stamp, tutorial, sent toast, load error
- **Files**: `src/features/swipe/components/DecisionButtons.tsx`, `ProfileDetail.tsx`,
  `SwipeableCard.tsx`, `hooks/useDeck.ts`, `screens/DeckScreen.tsx`, `de.json` (`swipe.*`)
- **Tests**: `src/features/swipe/__tests__/DeckScreen.test.tsx` (captions AC-4; stamp and tutorial
  title AC-5; button like without match shows the toast and the next card AC-6; with match opens
  `/match-found` and shows no toast AC-7; skip shows no toast; load error with retry AC-8); update
  `DeckCardView.test.tsx`
- **Depends on**: T3

## T5 — Requests screen
- **Files**: `src/features/swipe/components/LikedTile.tsx`, `ReceivedLikesList.tsx`, `LikesList.tsx`,
  `hooks/useLikes.ts`, `screens/ReceivedLikesView.tsx`, `SentLikesView.tsx`, `de.json` (`likes.*`)
- **Tests**: `__tests__/LikesScreen.test.tsx` (title and segments AC-9; empty states AC-12; load error
  on both segments AC-16; withdraw dialog in both variants, cancel and confirm AC-14; toast only after
  a successful withdraw AC-15); `ReceivedLikesList.test.tsx` (counts 1 and N AC-10; "Zusagen" and
  "Nicht jetzt" AC-11); `LikesList.test.tsx` (count line, both status labels, action text AC-13)
- **Depends on**: T3

## T6 — Match screen: shared-sport line
- **Files**: `src/features/match-chat/model/shared-sports.ts`, `screens/MatchFoundScreen.tsx`,
  `de.json` (`match.found.sport`)
- **Tests**: `__tests__/shared-sports.test.ts` (none, one, several, two disciplines of one sport, open
  level, partner without ratings); `__tests__/MatchFoundScreen.test.tsx` (line shown, hidden without
  common sport and when own data fails; title; AC-7)
- **Depends on**: none

## T7 — Chats, chat and community texts
- **Files**: `de.json` (`match.list.*`, `match.chat.*`, `community.loadError`),
  `src/features/training-posts/screens/CommunityScreen.tsx`
- **Tests**: `src/features/match-chat/__tests__/chat-texts.test.tsx` (new-partner row and empty list
  AC-17; empty chat, end button and confirm dialog AC-18; 404 text AC-19);
  `src/features/training-posts/__tests__/CommunityScreen.test.tsx` (load error with retry AC-16)
- **Depends on**: T3

## T8 — Wording scan and final gate
- **Files**: `de.json` (leftovers only)
- **Tests**: `test/wording.test.ts` (every string value, no "like", "liken", "geliked", "match";
  AC-3); then `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile` exit 0 (AC-22)
- **Depends on**: T1–T7
