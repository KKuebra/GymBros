# Variant A ("Fullbleed") in React Native

How the variant A look of `docs/styleguide.md` §12 is built in `apps/mobile` (2026-12-15).

## Photo scrim

- `shared/ui/atoms/PhotoScrim` uses `expo-linear-gradient` (approved 2026-12-15, ADR addendum).
  It wraps the text block (`children`) and puts a fade above it (`variant`: card/hero 96, tile 48, bar 24).
- The gradient stops follow the measured height (`onLayout`): from the top of the text block down the
  scrim is at least `color.scrim.text` (0.90), so the §4 rule 6 holds for any text length and font scale.
- The styleguide still describes the stacked-View fallback; it is not needed any more.

## Theme

- Every colour, including the `rgba(...)` overlays, lives in `shared/theme/colors.ts`. The theme test
  reads the hex **and** rgba rows of the styleguide tables (§2, §12.1), so a new overlay needs a token row
  in §12.1 first.

## Sports, levels and goals

- `level-form` exports `sportDisplay(sportId, disciplineId)` (emoji, short name, full name, category) and
  `levelKey(level, "short" | "full")`; i18n keys `levels.short.*` (cards, chips, tiles) and `levels.level.*`
  (profile detail, filter sheet).
- `training-goals` exports `GOAL_ICONS` (Ionicons per goal, §12.2).

## Swipe gesture

- Still React Native `PanResponder` + `Animated` (no gesture-handler worklets, works in Expo Go).
  `useSwipeGesture` returns `fling(decision)`, so buttons and the profile detail fly the card out the
  same way as a drag; a second fling during the flight is ignored.

## Liked lists

- `GET /v1/me/likes` and `/v1/me/likes-received` return the whole `DeckCard` per person, so the grid can show
  the first sport and open the profile detail without another request.
