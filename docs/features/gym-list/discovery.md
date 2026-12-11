# Discovery: Gym list (hand-maintained list of gyms)

> Gate 1 skipped under D15 (Kübra, 2026-12-10): written by the product-owner without a Kübra gate.
> Every decision taken instead of asking her is listed in "Assumptions (no Kübra gate, D15)".
> Backlog item: B-09. Milestone: M1 Identity. Has UI: no (data and read access only; the
> selection screen belongs to `gym-membership`). Lives in `docs/features/gym-list/`.

## Problem
GymBros shows people and posts only within a gym (plus Wellpass users). For that, the gyms must
exist before any user can choose one. Users may not create gyms themselves (backlog "Not in MVP"),
so the team needs a controlled, small list that is the same in every environment and can be
changed without building an admin tool.

## Target users
- Every new user — needs to find the own gym in a short, unambiguous list (used by
  `gym-membership`).
- The team / Kübra as operator — needs to add or rename a gym with little effort and a review step.
- Developers and the clan validation — need the same gyms in local, test and production
  databases.

## Goal and value
After this ships, the 3 start gyms (D5) exist in every environment and the app can list them. A
change to the list goes through a normal PR, so Kübra sees and approves every gym in the review.
It worked when a user in `gym-membership` can pick each start gym and two branches of the same
chain can be told apart.

## Scope
### In
- A versioned list of gyms in the repository, applied on every deploy (ADR: "the gym list is a
  versioned seed file in the repo applied on deploy").
- Per gym: a display name and a location label (city and district or street) so branches of the
  same chain can be told apart (D24).
- Read access for signed-in users to the list of active gyms, sorted by name.
- Adding a gym and correcting its name or location label via a PR.
- The 3 start gyms in Kübra's city as the first entries (D5).

### Out
- Users creating or suggesting gyms in the app (backlog "Not in MVP"; trigger: requests for
  missing gyms exceed what we add by hand).
- An admin screen for gyms (ADR: no separate admin product).
- Removing or merging gyms (D24; trigger: a start gym closes or leaves; then decide what happens to
  its members).
- Gym logos, opening hours, maps, geolocation, "gyms near me" (backlog "Not in MVP").
- Any integration with gym or Wellpass systems.

## Constraints
- Accessibility: no UI of its own; names and labels must be plain text that screen readers can
  read (no abbreviations only understandable from a logo).
- No personal data: the list holds only public business data of gyms.
- Budget: no extra service; part of the existing database and deploy.
- Tests: automated only; applying the list twice must not create duplicates.

## MVP and cut-first list
- MVP (user-visible, through `gym-membership`): the 3 start gyms can be selected.
- Cut first if time runs short: 1. location label (only if all start gyms have clearly different
  names). Nothing else: without gyms no user can finish onboarding.

## Tensions and decisions
- 2026-12-10 — Gyms "created by hand" vs. no admin product → the list is a file in the repo, changed
  by PR (ADR); Kübra approves every change by merging.
- 2026-12-10 — Gym chains with several branches in one city vs. a list with names only → each gym
  has a location label (D24).
- 2026-12-10 — Removing a gym vs. members who chose it → removal is out of the MVP (D24); revisit
  when a gym actually leaves.

## Assumptions (no Kübra gate, D15)
Decisions taken by the product-owner instead of asking Kübra. Each can be changed in the PR review.
1. B-09 stays a feature of its own (slug `gym-list`), separate from B-02 (`gym-membership`),
   because architecture §3 lists both slugs separately. B-09 is done before B-02 (roadmap M1).
2. Per gym: display name plus location label; no other fields (D24).
3. The list is readable only by signed-in users, because only they need it and nothing public is
   gained by exposing it. Trigger: a public page needs the list.
4. The team may enter placeholder gyms clearly named as test data for development. The real names
   and location labels of the 3 start gyms are public business data that only Kübra knows; she
   enters or confirms them in the PR when she provides them. Until then the placeholders stay
   (D25). This is input data, not an open decision.
5. Renaming a gym keeps its members; the new name is shown everywhere.
6. No gym is ever deleted in the MVP (D24).

## Risks
- Wrong or ambiguous gym names make users pick the wrong gym and end up in the wrong deck —
  location label (assumption 2), Kübra checks names in the PR.
- The start gyms are not known to the team — placeholders until Kübra fills them (assumption 4).
  Trigger: Kübra provides the names.
- A user's gym is not on the list — cannot use GymBros as intended; `gym-membership` shows a hint
  with the contact link. Trigger: repeated requests via support.

## Open questions
- How the list is applied on deploy and kept stable (IDs) when names change — owner:
  software-architect (design).

## Decision
Not gated (D15, Kübra, 2026-12-10). Decided by the product-owner on 2026-12-10; Kübra reviews the
result in the PR.
