# Discovery: Gym membership (choose gym, Wellpass checkbox)

> Gate 1 skipped under D15 (Kübra, 2026-12-10): written by the product-owner without a Kübra gate.
> Every decision taken instead of asking her is listed in "Assumptions (no Kübra gate, D15)".
> Backlog item: B-02. Milestone: M1 Identity. Has UI: yes. Lives in `docs/features/gym-membership/`.
> Depends on: `account` (B-01), `gym-list` (B-09).

## Problem
GymBros connects people who train in the same place. A user must say where they train so the app
knows whom they see and to whom they are shown. Wellpass members train in several gyms; the
product treats them in both directions across all gyms (D3). Users must understand that effect
before they choose it, because it decides who can see their profile and posts.

## Target users
- Members of one start gym — need to pick their gym quickly from a short list.
- Wellpass members — need to say they use Wellpass and understand that they then see, and are
  shown to, people of all gyms (D3).
- Screen reader and large-font users — need a list and a checkbox that are fully operable and
  whose effect is explained in text.
- Users whose gym is not listed — need to know why and whom to contact.

## Goal and value
After this ships, every user has exactly one gym and a Wellpass yes/no, both changeable later.
This is the input for the visibility rule of swipe (M2) and posts (M4). It worked when a new user
can pick a gym and set Wellpass during onboarding, can change both later, and the stored values
are those the visibility rule needs (proven by automated tests).

## Scope
### In
- Onboarding step: choose exactly one gym from the list (`gym-list`), shown with name and location
  label.
- Wellpass checkbox in the same step, unticked by default, with a short explanation of its effect
  next to it: "you will see people and posts of all gyms and be shown in all gyms" (D3, D24).
- Hint for users whose gym is missing, with a link to the contact page (B-17); no request form.
- Change gym and Wellpass later from the own profile or settings, any time, no limit (D24).
- The own gym appears on the own profile; other users will see the gym name on the profile in M2
  (D24).

### Out
- Proof of gym or Wellpass membership (backlog "Not in MVP"; B-12 Could).
- Several gyms per user (backlog assumption 2).
- Wellpass opt-out of cross-gym visibility (D3).
- Showing the Wellpass status to other users (D24).
- Requesting a missing gym in the app (trigger: requests via support exceed what we add by hand).
- Location, distance, "near me".

## Constraints
- Accessibility: BFSG / WCAG 2.1 AA. Gym list as single-choice rows with selected state not by
  colour alone; checkbox with its explanation as accessible description; at least 48 touch target
  (styleguide §11).
- Privacy: the gym is personal data (where a person trains); it is shown only to users allowed by
  the visibility rule (architecture §6), never publicly.
- The visibility rule itself (who sees whom) is built in M2 `swipe`; this feature only stores the
  choice.
- Tests: automated only.

## MVP and cut-first list
- MVP (user-visible): pick a gym and Wellpass in onboarding; change both later.
- Cut first if time runs short: 1. changing gym and Wellpass later (workaround: support contact,
  changed by hand). 2. Wellpass checkbox as a whole, only together with the backlog cut "Wellpass
  cross-gym visibility" (cut-first item 2), then everyone sees the own gym only.

## Tensions and decisions
- 2026-12-10 — Two-sided Wellpass without opt-out (D3) vs. users who tick it without knowing they
  are shown in all gyms → the effect is stated in text next to the checkbox, default unticked
  (D24), so the choice is informed.
- 2026-12-10 — Free gym change vs. people jumping between gyms to widen their deck → no limit in the
  MVP (D24); self-declared membership already allows this (accepted risk). Trigger: observed abuse.
- 2026-12-10 — Showing the gym on profiles vs. data minimisation → gym name shown (helps when a
  Wellpass user sees people of other gyms, and to the own gym it is no news); Wellpass status not
  shown, because nobody needs it to decide (D24).

## Assumptions (no Kübra gate, D15)
Decisions taken by the product-owner instead of asking Kübra. Each can be changed in the PR review.
1. B-02 stays separate from B-09 (architecture §3 lists `gym-membership` and `gym-list` as two
   slugs).
2. Gym and Wellpass are chosen in one onboarding step, right after email verification (D19).
3. Wellpass is unticked by default and explained in text next to the checkbox (D24).
4. Gym and Wellpass can be changed any time, without a limit (D24; backlog assumption 15 confirmed).
   After unticking Wellpass the user is shown in the own gym only again.
5. Existing matches and chats are kept when a user changes gym or unticks Wellpass; only the deck
   and feed change. To be confirmed by the `match-chat` design in M2 (owner: software-architect).
6. Other users see the gym name on a profile, not the Wellpass status (D24).
7. A missing gym is handled through the contact page (B-17), not a form.
8. The name "Wellpass" is used only descriptively as text ("I use Wellpass"), without logo, as
   already in the backlog. Trigger: any objection by the trademark owner.

## Risks
- Fake Wellpass ticks widen visibility (known, accepted by Kübra, D3).
- Users of unlisted gyms sign up and pick a wrong gym to get in — accepted for the MVP. Trigger:
  support requests or reports about people from other gyms.
- Users do not understand Wellpass visibility despite the text — trigger: complaints about being
  shown in other gyms (see backlog "Not in MVP": Wellpass opt-out).

## Open questions
- Where exactly "change gym / Wellpass" lives (profile or settings) — owner: ux-designer (preview,
  decided by the team under D15).
- Whether a gym change needs a confirmation because the deck changes — owner: ux-designer.

## Decision
Not gated (D15, Kübra, 2026-12-10). Decided by the product-owner on 2026-12-10; Kübra reviews the
result in the PR.
