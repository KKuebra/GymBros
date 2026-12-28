---
blocker: 0
note: 3
---

# Review: GB-039

> Written by the software-architect in the review phase.

## Verdict
Clean: all ten acceptance criteria are implemented as hand-written static HTML with no new package. `npm run test:site` passes (69/69). Three non-blocking notes follow.

## Blockers
None.

## Notes
- `infra/site/datenschutz.html:101` — The legacy "Zurück" link points to `/`, and the page body still has the old test-group text. This is intended (GB-040 rewrites the body, AC-6 excludes it). If GB-040 is not merged before release, the old text goes public → add this to the release checklist, as plan.md already says.
- `infra/site/site.test.mjs:178-237` — AC-10 is only checked through static prerequisites (viewport meta, `overflow-wrap`, no tables). The 360 px rendering and the `/en` redirect (edge case) are not measured → the tester should say "unverified" in the report. Alternatively, run a local Caddy once for `/en`.
- `infra/site/hilfe.html:37` and `infra/site/en/support.html:37` — The text "Wir prüfen jede Meldung innerhalb von 24 Stunden" / "We review every report within 24 hours" is a service promise that the spec does not require. It matches `report.okText` in `preview/notes.md:159` → keep it; Kübra confirms the wording in the PR, as the spec requires.

## Checked
- [x] Every acceptance criterion is implemented (AC-1 to AC-10; the `web.support.1` and `web.osm.1` texts are verbatim and `web.osm.1` comes first)
- [x] Architecture and layer boundaries respected (no Caddy, CSP or deploy change; no script, no external resource)
- [x] Error handling, input validation, no secrets in code (only the public contact data from the spec)
- [x] Tests cover the change (generic per-page checks, a content table, a self-test of the forbidden-word helper, Node built-ins only)
- [x] Lint rules (function length, complexity) hold (all helpers are short; `eslint` was not run on `.mjs`)
