# Run evidence: GB-034 (test phase)

Commit `1d87e1d` plus the uncommitted test file
`apps/api/test/account-deletion-tester.integration-spec.ts`. Date 2027-01-01.
Container: `mobile` service of `.agentic/docker/compose.yml` (superset of the `api` volumes),
`node -v` = v26.15.1, PostgreSQL 18, own database `ticket_gb_034` (dropped afterwards).

| Command | Exit | Output |
|---|---|---|
| `npm ci` | 0 | |
| `npm run build:shared` | 0 | |
| `npm run db:migrate:deploy -w @gymbro/api` | 0 | |
| `npm run lint` | 0 | api, mobile, shared: `eslint . && tsc --noEmit` |
| `npm test` | 0 | api 42 suites / 331 tests; mobile 55 / 467; shared 1 / 13 |
| `npm run test:integration -w @gymbro/api` | 0 | 22 suites / 243 tests |
| same, `-- account-deletion ops-user-deletion user-foreign-keys`, 3 times | 0 | 5 suites / 40 tests each |
| `npm run build -w @gymbro/api` | 0 | |

Foreign keys checked (AC-12): `deck_filters_user_id_fkey`, `gym_memberships_user_id_fkey`,
`gyms_created_by_user_id_fkey`, `level_assessments_user_id_fkey`, `match_members_user_id_fkey`,
`media_owner_user_id_fkey`, `messages_sender_id_fkey`, `one_time_codes_user_id_fkey`,
`profiles_user_id_fkey`, `refresh_tokens_user_id_fkey`, `swipe_decisions_swiper_id_fkey`,
`swipe_decisions_target_id_fkey`, `training_goals_user_id_fkey`, `training_posts_author_id_fkey`.

## Built CLI (`npm run ops:delete-user -w @gymbro/api`)
One seeded user with one media file.

| Arguments | Exit | Output |
|---|---|---|
| `<email> --dry-run` | 0 | `Dry run, would delete user <id>: 0 photos, 0 training posts, 0 matches.`; user and folder still there |
| `<EMAIL in other case> --confirm` | 0 | `Deleted user <id>: 0 photos, 0 training posts, 0 matches.`; no user, no media folder |
| same e-mail again | 1 | `UserNotFoundError: No account found for the given e-mail.` (e-mail not in the error) |
| no flag | 1 | usage line |

The summary counts are zero because the seeded user had a file but no media row. Non-zero counts
are covered by `ops-user-deletion.integration-spec.ts`.

## Probes (temporary spec, removed after the run)
- `races [delete 204 x6, msg 201 x12, msg 404 x6, swipe 201 x2, swipe 404 x3, swipe 500 x1]`
- `foreign pending gym: put 200, delete 500`
- `200k messages: 204 in 248 ms`
