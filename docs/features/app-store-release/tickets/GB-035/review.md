---
blocker: 0   # must be fixed before the tester sees it
note: 4      # worth knowing, does not block
---

# Review: GB-035

> Written by the software-architect in the review phase.

## Verdict
No blockers: the change follows the plan, keeps the layer boundaries and covers the acceptance criteria with tests. This is a static review of commit `ebc3d68`; lint, type check and tests were not run here, so AC-28 is still to be proven by command evidence.

## Blockers
- None.

## Notes
- `apps/api/src/modules/blocks/__tests__/blocks.service.spec.ts:131`, `apps/api/test/safety-constraints.integration-spec.ts:217` — lines are longer than Prettier's default width, so `npm run format:check` would likely fail (it is not part of `npm run lint` or AC-28). → Run `npx prettier --write` on the files changed by this ticket and check the result with `npm run format:check`.
- `apps/api/src/modules/auth/__tests__/auth.service.spec.ts:96`, `packages/shared/src/contracts/account.ts:1`, `packages/shared/src/constants/__tests__/constants.spec.ts:68`, `apps/api/test/terms-acceptance.integration-spec.ts:199` — changes outside the ticket scope (new auth tests, `SUPPORTED_LOCALES` now defined only once, fixtures and expectations adapted to GB-027/GB-033). They look like repairs of the merged base, but the plan does not mention them. → Name them in the MR description so the merge reviewer does not read them as GB-035 behaviour.
- `apps/api/src/modules/blocks/block-list.service.ts:3` — `blocks` imports the keyset cursor from `match-chat/domain`, an internal file of another module (the plan chose reuse over a copy). A change to the chat cursor would silently change the block list cursor. → When a further list needs it, move `cursor.ts` and its spec to `apps/api/src/common/pagination/`.
- `apps/api/src/modules/match-chat/match.service.ts:129` — `requirePartnerId`, like every other caller in this ticket, uses only `userIds` but `forViewer` also runs the post and message queries (three queries per message list, send and read marker, including the 2-3 s chat polling). Within the performance requirement today. → If GB-036 shows load, add `ExclusionsService.userIdsFor(viewerId)` and use it in `visibility` and `match-chat`.

## Checked
- [x] Every acceptance criterion is implemented (AC-25 and AC-28 are command checks, not run here)
- [x] Architecture and layer boundaries respected (`safety` depends only on `database` and `common`; migration adds new tables only and matches design §4.3, with the stricter status CHECK recorded in the plan; API contract matches `api.md` and `packages/shared`)
- [x] Error handling, input validation, no secrets in code
- [x] Tests cover the change (feature, no failing-test-first requirement)
- [x] Lint rules (function length, complexity) hold (by reading; `npm run lint` not run)

The known gaps listed under "Risks / open questions" in `plan.md` (block vs. swipe and block vs. send races, replayed swipe for a hidden target, unmatch of a hidden match) were checked against the code and are accurate.
