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
  `useSwipeGesture` returns `fling(decision)`, so the ✕ / ✓ buttons fly the card out the
  same way as a drag; a second fling during the flight is ignored.

## Scrolling deck card + swipe (2026-12-15)

The deck card is a vertical `ScrollView` (photo page of the measured deck height, then `ProfileBody`)
inside the swipeable `Animated.View`. How the two gestures share a touch:

- **Direction lock** (pure, `model/swipe-gesture.ts`): `dragAxis(dx, dy)` is `undefined` below 10 dp,
  `horizontal` when |dx| > 1.2 × |dy|, else `vertical`; `lockAxis` keeps the first axis for the whole touch.
  The lock resets in `onStartShouldSetPanResponderCapture` (which always returns `false`, so taps reach ⓘ).
- **Capture phase:** the card claims with `onMoveShouldSetPanResponderCapture` once the lock is horizontal.
  Capture runs parent-first, so the card wins before the ScrollView or a `Pressable` inside it.
  A vertical lock is never claimed, so diagonal scrolling never moves the card.
- **iOS native scroll:** `UIScrollView` keeps scrolling natively even when JS owns the touch (RN's touch
  handler cannot be cancelled by a descendant scroll view). So on grant the hook sets `scrollEnabled=false`
  on the card's ScrollView (that cancels the native pan); release/terminate enables it again.
- **Termination:** while swiping, `onPanResponderTerminationRequest` returns `false`, so the ScrollView's
  `onScrollShouldSetResponder` cannot take the touch back. Android: PanResponder blocks the native
  responder on grant by default (`onShouldBlockNativeResponder`).
- **Known limit:** a touch that starts while the ScrollView is still decelerating belongs to the ScrollView
  (`_isAnimating` in its start capture), so that one touch only stops the scroll; the next one swipes.
- **Next card at the top:** the top card is keyed by `userId`, so its ScrollView remounts. The deck height
  is measured outside the keyed part (`DeckContent`), so a new card never renders a frame without height.

## Liked lists

- `GET /v1/me/likes` and `/v1/me/likes-received` return the whole `DeckCard` per person, so the grid can show
  the first sport and open the profile detail without another request.
