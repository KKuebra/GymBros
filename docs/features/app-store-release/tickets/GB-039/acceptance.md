---
verdict: accepted
---

# Acceptance: GB-039

> Written by the product-owner in the accept phase. `rejected` sends the
> ticket back to the developer. Kübra gives the final approval on the MR.

## Verdict
The DE/EN landing and support pages, language switch and OSM/ODbL statement are delivered as specified. All ten acceptance criteria are met on the test report's evidence (`npm run test:site` 69/69, 0 failed, and hand-read pages).

## Story fit
- AC-1: met. DE and EN landing state the purpose, Germany and Thailand, 18+. They show the App Store link with target `#` and link to terms, privacy and support.
- AC-2: met. The language switch is on every page, targets are paired, and the current language is marked.
- AC-3: met. `lang` and title are correct per page.
- AC-4: met. Support pages carry the contact data and the report, block and delete how-tos.
- AC-5: met. The OSM/ODbL statement is there, with `web.osm.1` first, both links and the request path.
- AC-6: met. No forbidden words or `noindex` outside the `datenschutz.html` body, which the spec excludes until GB-040.
- AC-7: met. Footer and brand links are in place.
- AC-8: met. No dead internal link.
- AC-9: met. No script, no external resource, and the CSP is unchanged.
- AC-10: met on static prerequisites only (viewport meta, wrapping). The real 360 px rendering is unverified, which is a note and not a rejection.
- Out of scope respected: the diff touches only `infra/site/`, `package.json` and docs, with no Caddy or CSP change and no legal texts.

## Documentation checked
- [x] README / onboarding: no update. The new root script `test:site` appears only in ticket docs, not in README or `docs/onboarding.md`. It is a note and not a reason to reject.
- [x] architecture.md: no structural change (static files, no new package).
- [x] accessibility.md: not required (project override).
- [x] styleguide.md: no change needed (static site CSS).

## Notes for Kübra (not blocking)
- Before release, run a local Caddy and open `/en`. It must serve `/en/`, not a 404.
- `datenschutz.html` still has the old "Testgruppe" and "TestFlight" body text until GB-040 lands. Put it on the release checklist.
- Read the DE and EN wording in the MR. This includes the "within 24 hours" promise in the support pages. The spec does not require it, but it matches `preview/notes.md`.
- Suggestion for the backlog: mention `npm run test:site` in `docs/onboarding.md`.

## Reasons for rejection
None.
