# Story: Level form (self-assessment per sport category)

> Written by the product-owner under D15. Backlog item B-03, milestone M1. Depends on `account`.
> Basis: [discovery.md](discovery.md), backlog D2, D19, D22. Preview: `preview/` (built in parallel by the ux-designer; reference only).
> The ticket cut is done by the software-architect in `design.md`.

## User story

**US-1** As a new user, I want to state my level in the sports I do (Bodybuilding, Boxing, Cardio, Strength) with a clearly described scale, so that partners of a suitable level can find me.

**US-2** As a user, I want to change my levels later, so that they stay true as I progress or take up another sport.

## Acceptance criteria

### Rating in onboarding (US-1)
- **AC-1** (Must) — Given I finished the gym step, Then the next screen shows the four categories: Bodybuilding, Boxen, Cardio, Kraft.
- **AC-2** (Must) — Given a category, Then I can choose exactly one of: Einsteiger, Fortgeschritten, Profi, or "not rated". "Not rated" is the starting state.
- **AC-3** (Must) — Given a level choice, Then its short description is visible at the choice, before I select it, not only after.
- **AC-4** (Must) — Given I rated none of the four categories, When I try to continue, Then I cannot, and I am told in text that at least one category must be rated.
- **AC-5** (Must) — Given I rated one to four categories, When I continue, Then my ratings are saved and I move on to the next step (display name and photo).
- **AC-6** (Must) — Given a category I rated, When I set it back to "not rated", Then it counts as not rated again; I can still continue if another category is rated.
- **AC-7** (Must) — Given I leave before continuing and sign in again, Then I return to this step (`account` AC-13) and see the ratings I had saved, if any.

### Change later (US-2)
- **AC-8** (Must) — Given I finished onboarding, When I open my own profile, Then I see my rated categories with their level and can open the level screen to change them.
- **AC-9** (Must) — Given the level screen, When I change, add or remove ratings and save, Then my profile shows the new ratings. At least one category must stay rated.
- **AC-10** (Must) — Given I change ratings several times, Then there is no limit or waiting time.
- **AC-11** (Should) — Given I leave the level screen without saving, Then nothing changes.

### Data (for M2, proven by tests now)
- **AC-12** (Must) — Given any complete user, Then the stored ratings are only from the fixed four categories and three levels, at most one level per category, at least one category rated.
- **AC-13** (Must) — Given a category I did not rate, Then I am not treated as having a level in it (not shown for it in the filter, M2) and it does not appear on my profile.
- **AC-14** (Must) — Given other users look at my profile (M2), Then they see my rated categories and levels, and no unrated categories.

## Edge cases and errors
- Nothing rated → blocked with a text message (AC-4); the blocked state is never silent.
- All four rated at the same level, or at different levels → both valid; no plausibility check.
- Saving fails (offline) → I am told it was not saved; previous ratings stay; entries on screen are kept for retry.
- Double tap on save → one save, no error.
- Small screen and 200 % font → four categories with three levels and descriptions remain fully reachable by scrolling; no text is cut off or hidden.
- Someone changes ratings to a lower level → allowed; no reasons asked, no history shown.

## Quality requirements
- Accessibility (WCAG 2.1 AA, BFSG):
  - **AC-A1** — Each category is a labelled single-choice group; a screen reader announces the category, each level with its description, and which one is selected.
  - **AC-A2** — "Not rated" is a real, labelled option, not just the absence of a choice.
  - **AC-A3** — Selected state is visible by more than colour; contrast per styleguide; visible focus.
  - **AC-A4** — Touch targets at least 48; fully operable by keyboard / switch control; usable at 200 % font.
  - **AC-A5** — The "at least one" error is text and announced.
  - An automated a11y check per screen (testing rule).
- Security / GDPR: levels are profile data, shown only under the visibility rule; deleted with the account.
- Categories and levels are one fixed list shared by app and API; no free text.
- Language: German UI only. Draft level texts in discovery assumption 1; final wording in the PR for Kübra's review.

## Priorities
| Item | Priority | Why |
|---|---|---|
| Rate categories with three levels and "not rated" (AC-1, 2, 5, 6) | Must | Input of the swipe filter, the differentiator |
| Description at each level (AC-3) | Must | D2 "clear description"; cut-first fallback is one explanation for the whole scale |
| At least one rated (AC-4, 12) | Must | D2 |
| Resume after leaving (AC-7) | Must | D19 |
| Change later (AC-8 to 10) | Must | Levels change; filter input must stay true |
| Discard without saving (AC-11) | Should | Convenience |
| Profile and filter data (AC-13, 14) | Must | M2 depends on it |
| Accessibility criteria (AC-A1 to A5) | Must | BFSG, never optional |

## Out of scope
Computed levels, quizzes, scores; more categories or user-defined sports; more than three levels or category-specific texts; training goals, times, preferred partner level; sorting or ranking by level; free text per category; the swipe filter itself (M2).

## Assumptions
Those of [discovery.md](discovery.md) apply. Added here:
1. "Not rated" is the starting state of every category, so a user cannot accidentally get a level.
2. AC-13 and AC-14 are tested at data level now and with the real swipe and profile views in M2.
3. Descriptions are generic per level and identical across categories (D22); fit for Cardio is a known risk handled after tester feedback.
