# App wording: training requests instead of likes

## Question
Where do the release texts come from, which names stay internal, and what breaks when a text changes?

## Answer
**Source of the texts:** the wording table in `preview/notes.md` (DE and EN column) is normative. Its
keys are not the keys in `de.json`; the mapping is the key table in `tickets/GB-042/plan.md`.

**Internal names stay:** the route `likes`, the i18n groups `likes.*` and `match.*`, `useLikes` and the
API paths still say like and match. Only text values changed, so do not rename them along the way.

**Texts built from parts:** some sentences are split over several keys, because one part is highlighted.
A translation has to keep the leading and trailing spaces:

| Sentence | Keys |
|---|---|
| "3 Leute wollen mit dir trainieren. ..." | `likes.received.count_*` + `likes.received.wants_*` |
| "3 Anfragen von dir." | `likes.sent.count_*` + `likes.sent.fromYou` |
| "Du und Jonas wollt zusammen trainieren." | `match.found.textStart` + name + `match.found.textEnd` |

**Names in texts:** `escapeValue` is off, but names such as `{{count}}` or `$t(common.appName)` are still
shown literally, because i18next does not process inserted values again (`skipOnVariables`, on by
default). Do not turn that option off.

**Icon:** the requests tab uses `barbell`. Do not use the Ionicon `fitness`: its glyph is a heart.
`fitness` is also a sport id, so a plain text search finds more than icons.

**Tests that guard the wording** (`apps/mobile/test/`):

| Test | Checks |
|---|---|
| `wording.test.ts` | no value in `de.json` contains "like" or "match" |
| `wording-table.test.ts` | the approved German texts, verbatim |
| `app-name.test.ts` | the old name "GymBros" appears nowhere in `app.json`, `de.json` and the source |
| `icon-names.test.ts` | no heart icon, no `fitness` icon |

The text checks cover German only. GB-043 has to extend them to `en.json`, and to the permission texts
if those move from `app.json` into Expo `locales` files.

**Known gap:** `ChatScreen` shows "Dieser Chat ist nicht mehr verfügbar." for every load error of the
match, also offline, not only for a 404. This is older than GB-042.

## Where it applies
- `apps/mobile/src/shared/i18n/locales/`, `apps/mobile/src/features/{swipe,match-chat}/`
- GB-043 (English texts) and every ticket that adds texts

## Source
- GB-042: `spec.md`, `plan.md`, `test-report.md` (note 4); `preview/notes.md`
- `node_modules/i18next/dist/cjs/i18next.js` (27.2.12, `skipOnVariables: true`)

_Last confirmed: 2027-01-01 in GB-042_
