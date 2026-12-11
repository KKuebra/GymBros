# Story: Gym list (hand-maintained list of gyms)

> Written by the product-owner under D15. Backlog item B-09, milestone M1. No UI of its own: users see the list in `gym-membership`.
> Basis: [discovery.md](discovery.md), backlog D5, D24. No preview (no UI).
> The ticket cut is done by the software-architect in `design.md`.

## User story

**US-1** As a new user, I want to find my own gym in a short, clear list, so that I end up in the right gym and see the right people.

**US-2** As the team (Kübra and developers), I want to add or correct a gym through a normal reviewed change, so that every gym is checked by Kübra and no admin tool is needed.

## Acceptance criteria

- **AC-1** (Must) — Given I am signed in, When the app asks for the list of gyms, Then I receive every active gym with its name and location label, sorted by name.
- **AC-2** (Must) — Given I am not signed in, When the list is requested, Then I get no list.
- **AC-3** (Must) — Given a fresh environment (local, test or production), When the app is deployed, Then the start gyms exist without any manual step.
- **AC-4** (Must) — Given the list is applied again on the next deploy, Then no gym appears twice.
- **AC-5** (Must) — Given two branches of the same chain, Then they are distinguishable because their location labels differ.
- **AC-6** (Must) — Given the team renames a gym or corrects its location label through the repository, When it is deployed, Then everyone who chose that gym stays a member and sees the new name.
- **AC-7** (Must) — Given the list, Then each name and location label is plain readable text without abbreviations that only a logo explains, and contains no personal data.
- **AC-8** (Should) — Given an entry with an empty name or a duplicate name and label in the same file, Then the deploy or test fails instead of accepting it.

## Edge cases and errors
- Empty list (no gym applied) → the app shows no choices; the team sees this as a failed deploy check (AC-3), not a user error.
- Very long gym name or label → the list returns it unchanged; display handling belongs to `gym-membership` (wrapping at 200 % font).
- No network → handled by `gym-membership` (retry message).
- A gym is removed from the file by mistake → not supported in the MVP; gyms are never deleted (D24). A test or review check should flag a missing gym that users have chosen.

## Quality requirements
- Accessibility: texts are plain and screen-reader-friendly (AC-7); the screen itself is covered in `gym-membership`.
- Security / GDPR: no personal data; read access only for signed-in users.
- Performance: the list is small (3 gyms at start); no paging needed.

## Priorities
| Item | Priority | Why |
|---|---|---|
| Gyms exist in every environment (AC-3, AC-4) | Must | Without gyms nobody can finish onboarding |
| Read access for signed-in users (AC-1, AC-2) | Must | Needed by `gym-membership` |
| Name plus location label (AC-5, AC-7) | Must | Avoids wrong gym choice (cut first only if all names differ clearly) |
| Rename keeps members (AC-6) | Must | Data integrity |
| Validation of the list file (AC-8) | Should | Protects against typos in the PR |

## Out of scope
Users creating or suggesting gyms; admin screen; removing or merging gyms; logos, opening hours, maps, geolocation; integrations with gym or Wellpass systems; public access to the list.

## Assumptions
Those of [discovery.md](discovery.md) apply. Added here:
1. The real names and location labels of the 3 start gyms are not known to the team. Until Kübra fills them in the PR, the file holds clearly marked placeholders: `[PLACEHOLDER GYM 1]`, `[PLACEHOLDER GYM 2]`, `[PLACEHOLDER GYM 3]` with location labels `[PLACEHOLDER LOCATION]`. This is input data, not a decision. No stakeholder test build before they are replaced.
2. "Sorted by name" means alphabetical in German collation.
3. AC-6 and the missing-gym check in the edge cases rely on gyms having a stable identity independent of the name (the architect decides how).
