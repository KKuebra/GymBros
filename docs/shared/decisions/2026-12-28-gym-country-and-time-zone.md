# 2026-12-28 — Country on the gym, time zone derived from it, Wellpass Germany only by constraint

> Architecture Decision Record. Software-architect, feature `app-store-release`
> ([design.md](../../features/app-store-release/design.md) §3.5). Affects gym-list, gym-membership,
> visibility and training-posts.

## Status
proposed (2026-12-28), part of the app-store-release batch for Kübra's approval

## Context
GymBro launches in Germany and Thailand. Wellpass users have no gym (D39) and are visible only within
the same country (Decision E); Wellpass is Germany only and Wellpass users are country DE
automatically (Decision H). `Europe/Berlin` is hard-coded for the 18+ day, the training-post day and
the post time in the app; a Thai post must show the right local day and time (AC-51).

## Options
1. **Country on gyms and on memberships** (options paper) — pro: explicit / contra: after Decision H
   the membership column is always "gym's country, or DE" → duplicated data that can drift.
2. **Country on gyms only; Wellpass = DE; CHECK that Wellpass gyms are German** — pro: one source;
   with the CHECK the existing D39 scope is already "same country", no visibility code change /
   contra: a future non-German Wellpass needs a schema change (then option 1).
3. **Time zone column per gym** — pro: ready for multi-zone countries / contra: not needed for DE and
   TH, more data to maintain.
4. **Device time zone for post days** — pro: no server data / contra: travellers split one gym's
   "today"; the day lock must be the same for the whole gym.

## Decision
Option 2 with a time-zone constant per country in `packages/shared`
(`DE → Europe/Berlin`, `TH → Asia/Bangkok`). `gyms.country_code` is `NOT NULL CHECK IN ('DE','TH')`,
plus `CHECK (NOT is_wellpass OR country_code = 'DE')`. A member's country is the gym's country; a
Wellpass user's country is `DE`. `post_day` is computed in the author's zone, "today" of the feed and
the day lock in the viewer's zone; responses carry `timeZone` for display. The 18+ check stays on
`Europe/Berlin` (it runs before a gym exists; Bangkok is ahead, so nobody is admitted early).

## Consequences
- Existing gyms and memberships migrate as DE without behaviour change (AC-50).
- AC-49 (Thai users never see Wellpass users) holds by the constraint and is covered by a test.
- The first country with several zones or a Wellpass outside Germany needs a new ADR (time-zone column
  or membership country).
