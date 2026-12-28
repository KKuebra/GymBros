# 2026-12-28 — App Review demo in production via a hidden gym

> Architecture Decision Record, feature `app-store-release` ([design.md](../design.md) §12).

## Status
proposed (2026-12-28), part of the app-store-release batch for Kübra's approval

## Context
Apple's reviewer needs a demo account with a full app: a finished profile in a gym with at least two
other complete profiles, training photos and a post, so deck, requests, chat and community are not
empty (AC-54). The live API must be reachable (AC-56). Seed data must not mislead real users (AC-55).
There is one production server and no staging (budget). The community feed shows only today's posts.
Every later app update is reviewed again.

## Options
1. **Demo profiles in a real gym** — contra: real members would see and contact fake people.
2. **Separate review environment** — contra: second server or stack, cost, drift; the reviewer would
   not test the live API.
3. **A gym with `status = 'hidden'` in production, filled by an operator script** — pro: visibility
   is per gym, so demo users and real users never meet; no new infrastructure; reusable for every
   review / contra: demo posts expire daily and must be refreshed.

## Decision
Option 3. `ops:review-demo seed` (production allowed, password from the environment, never printed)
creates the hidden gym "GymBro Review" (DE), the verified reviewer and 3 complete demo profiles with
3-4 training photos supplied by Kübra (her own; never committed, passed to the seed as a local
directory argument `--photos <dir>` and copied into the media store), one open request to the reviewer, one partnership
with messages, and today's posts. `ops:review-demo refresh` re-posts today's posts. Hidden gyms are not
searchable and cannot be joined through the API.

## Consequences
- Kübra runs `refresh` on the submission day and daily while "In Review".
- Reports from the reviewer reach Kübra like any other report; the review note says so.
- Demo accounts stay in production for later reviews; they are listed in the review runbook.
