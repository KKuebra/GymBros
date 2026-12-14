# Discovery: Level form (self-assessment per sport category)

> Gate 1 skipped under D15 (Kübra, 2026-12-10): written by the product-owner without a Kübra gate.
> Every decision taken instead of asking her is listed in "Assumptions (no Kübra gate, D15)".
> Backlog item: B-03. Milestone: M1 Identity. Has UI: yes. Lives in `docs/features/level-form/`.
> Depends on: `account` (B-01).

## Problem
People look for a training partner who does the same sport at a similar level; a beginner and a
competitive boxer rarely train well together. Today there is no shared, simple scale in the gym to
say "I box at intermediate level". The swipe filter in M2 (sport plus level range, backlog
assumption 9) needs this input from every user, and it is what sets GymBros apart.

## Target users
- Gym members who do one or more of the four sports — need to state their level quickly and
  understand what each level means, without a test or quiz (D2).
- Beginners — need to feel the scale is welcoming, not judging.
- Screen reader and large-font users — need levels and their descriptions readable and selectable.

## Goal and value
After this ships, every user has rated at least one of the categories Bodybuilding, Boxing,
Cardio, Strength with one level, and can change the ratings later. Others will see these levels on
the profile in M2, and the swipe filter uses them. It worked when a user can rate, skip and change
categories, cannot finish with zero ratings, and every level shows its description (proven by
automated tests).

## Scope
### In
- The four fixed categories from D2: Bodybuilding, Boxing, Cardio, Strength (German UI: Bodybuilding,
  Boxen, Cardio, Kraft).
- Three levels per category, the same scale for all (D22): Beginner, Intermediate, Pro (German
  UI: Einsteiger, Fortgeschritten, Profi), each with a short description shown at the choice.
- Per category: one level or "not rated". At least one category must be rated (D2).
- Onboarding step after gym selection (D19); change ratings later from the own profile, any time.
- Ratings appear on the own profile; other users see them in M2 (D22).

### Out
- Computed levels, quizzes, questions with a score (D2).
- More categories or user-defined sports (trigger: users ask for a sport that is not listed).
- More than three levels or category-specific level texts (Could, trigger: users report the
  generic texts do not fit a sport).
- Training goals, training times, preferred partner level (backlog "Not in MVP": smart matching).
- Sorting or ranking by level (backlog "Not in MVP").

## Constraints
- Accessibility: BFSG / WCAG 2.1 AA. Each level choice with its description as accessible text,
  selected state not by colour alone, "not rated" clearly available, at least 48 touch target.
- Categories and levels are a fixed list shared by app and API (architecture §3:
  `packages/shared` holds categories and levels).
- German UI only; the texts below are draft wording, final wording in the PR.
- Tests: automated only.

## MVP and cut-first list
- MVP (user-visible): rate one to four categories in onboarding with a described level; change
  later.
- Cut first if time runs short: 1. level descriptions shown inline (fallback: one short
  explanation for the whole scale). Nothing else: without ratings the swipe filter has no input.

## Tensions and decisions
- 2026-12-10 — "Levels such as Beginner, Intermediate, Pro" (D2) vs. a final scale → three levels,
  same for all categories (D22; backlog assumption 13 confirmed), because a short, uniform scale is
  easiest to understand and to filter.
- 2026-12-10 — "Clear description per level" (D2) vs. twelve sport-specific texts → one generic
  description per level, phrased by experience and independence, no numbers (D22). Smaller, and
  no invented thresholds such as "years of training".
- 2026-12-10 — Self-assessment can be inflated vs. no computation (D2) → accepted; the filter is a
  range, so small misjudgements still meet.

## Assumptions (no Kübra gate, D15)
Decisions taken by the product-owner instead of asking Kübra. Each can be changed in the PR review.
1. Scale (D22): three levels, same for all categories. Draft texts (German UI):
   - Einsteiger: "Du bist neu in diesem Sport oder trainierst unregelmäßig und lernst noch die
     Grundtechnik."
   - Fortgeschritten: "Du trainierst regelmäßig, beherrschst die Grundtechnik und trainierst
     selbstständig."
   - Profi: "Du trainierst seit Langem intensiv, beherrschst auch fortgeschrittene Technik und
     trittst vielleicht bei Wettkämpfen an."
2. German category labels: Bodybuilding, Boxen, Cardio, Kraft.
3. "Not rated" means "I do not do this sport here"; the user is not shown for that category in the
   filter (backlog assumption 7).
4. The level form is the onboarding step after gym selection (D19) and can be edited any time
   later, without a limit.
5. Other users see all rated categories with their level on the profile (D22); unrated categories
   are not shown.
6. No free text per category.

## Risks
- Users rate themselves higher or lower than they are — accepted (D2). Trigger: complaints about
  poor matches (backlog "Not in MVP": computed level).
- Generic level texts fit some sports poorly (for example Cardio) — trigger: feedback from testers
  (D14) in the first test build; then category-specific texts (Could).
- Categories change after launch and break stored ratings — any change goes through a migration and
  a new decision.

## Open questions
- Presentation of four categories with three levels each on a small screen at 200 % font — owner:
  ux-designer (preview, decided by the team under D15).

## Decision
Not gated (D15, Kübra, 2026-12-10). Decided by the product-owner on 2026-12-10; Kübra reviews the
result in the PR.
