# Exclusions and blocks: what the follow-up tickets build on

> Knowledge entry for GB-036 (reports), GB-037 (moderation), GB-049 and GB-050 (app).
> Rules: `docs/architecture.md` §4 and §6; contract: `docs/shared/prototype/api.md`.

## Question
Where does hiding take effect, what is not covered yet, and what must a ticket that writes hides or
adds a read path watch for?

## Answer

**Where hiding takes effect**
- `ExclusionsService.forViewer(viewerId)` (`safety`) is the only place that combines blocks (both
  directions), personal hides and auto-hides. Do not query these tables elsewhere.
- Only `userIds` is consumed so far, in two places: `VisibilityService.listVisibleUserIds` (deck,
  likes, feed, media and swipes inherit it) and `match-chat`. **`postIds` and `messageIds` are
  computed but used by nobody until GB-036.**
- `match-chat` does not go through `visibility`, because a match outlives a gym change. A new
  match or chat endpoint must call `MatchService.requirePartnerId` (404 for hidden partners) or
  pass `excludedUserIds` to the repository.
- Filter in SQL, not after the query; otherwise pages come back short. `<> ALL(${ids}::uuid[])` is
  true for an empty array, so "nothing hidden" needs no special case.

**Asymmetries that are intended**
- A block works in both directions; a personal hide only for the viewer.
- An auto-hidden person still sees themselves and their own posts.
- Unmatch (`DELETE /v1/matches/{id}`) still works for a hidden partner, so `MatchService.end`
  deliberately does not use `requirePartnerId`.

**Known gaps**
- **Replayed swipe:** `SwipeService.decide` answers a repeated decision before it checks
  visibility. After a block no decision exists, so the answer is 404. After a personal or auto-hide
  the decision remains, and repeating a like can return the match with the partner's card. Found by
  reading the code, not run. GB-036 creates these hides and should check it.
- **Block against an in-flight swipe:** a swipe that passed the visibility check just before the
  block commits can leave a decision or a match. Exclusions hide it, but it can reappear after
  unblocking. Accepted in the plan.
- **Block against an in-flight message:** the insert can hit the deleted match and answer 500, as
  with unmatch. Accepted in the plan.

**Schema details for GB-036 and GB-037**
- `reports.type`, `reason` and `status` have no default; every insert sets them.
- Closing a report sets `status`, `decision` and `decided_at` in one `UPDATE`.
  `reports_status_decision_check` is stricter than the design text and rejects any partial state.
- `subject_id` has no FK in `personal_hides`, `auto_hides` and `reports`. Rows about deleted
  subjects stay until code removes them; only the viewer's own `personal_hides` cascade.

**Cost**
- `forViewer` always runs three queries, also for callers that need only `userIds` (each message
  list, send and read marker, so chat polling too). Deck p95 in GB-035: 8.2 ms with and 7.7 ms
  without exclusions on a small data set. If load shows, the review suggests a separate
  `userIdsFor(viewerId)`.

## Where it applies
- `apps/api/src/modules/safety/`, `blocks/`, `visibility/`, `match-chat/`, `swipe/`
- Migration `20270101090000_safety`

## Source
- GB-035 plan (risks), review (note 4), test report (N2 to N4, performance)
- [ADR report storage, hiding and retention](../decisions/2026-12-28-report-storage-hiding-retention.md)

_Last confirmed: 2027-01-01 in GB-035_
