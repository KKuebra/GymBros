---
ticket_id: GB-025
feature: profile
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-022, GB-023, GB-024]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-025 — Own profile (app home) and edit name and photo

> Sources: `docs/features/profile/story.md` (AC-16 to AC-21, AC-A1 to AC-A4, edge cases),
> `docs/features/gym-membership/story.md` (AC-8: current gym and Wellpass visible, change
> reachable), `docs/features/level-form/story.md` (AC-8: rated categories visible, change
> reachable), `design.md` of `profile` ("Frontend", "UI structure", API contract of `GET` /
> `PATCH /v1/me/profile`, `PUT /v1/me/profile/photo`). Builds on GB-022 (`(app)/gym` route),
> GB-023 (`LevelSummary`, `(app)/levels` route), GB-024 (`PhotoPicker`, `PermissionHint`,
> `ProfilePhoto`, `usePickPhoto`, `display-name` model, `useAuthorizedImageSource`), GB-007 and
> GB-008. Built against the contract with a **mocked API client**.

## Goal

A complete user lands on their own profile as the app's home screen. It shows photo, display
name, gym with Wellpass status, and rated levels, each with a way to change it, plus a way to the
settings. The user can change the display name and replace the photo, as often as they like, can
leave without saving, and cannot remove the photo without replacing it.

## Scope

- `features/profile/`: `screens/OwnProfileScreen`, `screens/EditProfileScreen`,
  `components/ProfileSummary`, `api/profile.api.ts` additions (read, rename, replace photo),
  hooks `useProfile`, `useUpdateDisplayName`, `useReplacePhoto`, i18n keys, tests.
- Routes: `(app)/index` renders `OwnProfileScreen` (replacing the placeholder content) and new
  `(app)/profile/edit` renders `EditProfileScreen`.
- Additive prop changes to `PhotoPicker` of GB-024 (an existing remote photo) that keep GB-024's
  tests green.

## Assumptions

1. **A1** — The own profile is the M1 home (design). Later milestones may add tabs around it;
   this ticket builds no navigation bar.
2. **A2** — The screen loads three resources (profile, gym membership, level ratings). If any
   fails, the whole screen shows one error state with a retry (no partial profile).
3. **A3** — Saving name and photo together sends two requests, **photo first, then name**. If the
   photo succeeds and the name fails, the photo stays replaced (it is now the "current" photo), the
   name error is shown, and a retry sends only the name. This can leave a half-saved state; the
   message says what was saved.
4. **A4** — Saving with nothing changed sends nothing and goes back.
5. **A5** — Photos are shown from `fullPath` through `useAuthorizedImageSource`; if the image
   fails to load, the screen calls `retry()` once; a second failure shows the text "Das Foto konnte
   nicht geladen werden." (live region) in place of the image.
6. **A6** — The placeholder feature of GB-002 (`features/placeholder/`, its text and its tests) is
   deleted by the ticket that removes its **last** route usage. This ticket removes its usage in
   `(app)/index`; if no route imports it afterwards, the developer deletes the folder, its i18n
   keys and the GB-002 tests that render it (GB-002 AC-11 to AC-15), keeping GB-002's config and
   asset tests (AC-16). If another route still imports it, nothing is deleted.
7. **A7** — Texts are drafts (German, i18n keys `profile.own.*`, `profile.edit.*`); Kübra reviews
   them in the PR.
8. **A8** — The crop question is open (GB-024 A1): the edit screen shows the photo uncropped.

## Texts (German)

| Key | Text |
|---|---|
| own title | Mein Profil |
| section headings | Studio · Level |
| gym row | {{name}}, {{locationLabel}} · Wellpass: Ja / Wellpass: Nein |
| edit entries | Name und Foto ändern · Studio ändern · Level ändern |
| settings entry | Einstellungen |
| loading / load error | Dein Profil wird geladen … / Dein Profil konnte nicht geladen werden. Prüfe dein Netz und versuche es erneut. |
| photo load error | Das Foto konnte nicht geladen werden. |
| edit title | Name und Foto ändern |
| edit labels | Anzeigename (hint "1–30 Zeichen", counter "{{count}}/30" as in GB-024) · Dein Foto |
| photo status | Aktuelles Foto. / Neues Foto gewählt. |
| edit buttons | Neues Foto aufnehmen · Anderes Foto aus Galerie wählen · Speichern · Abbrechen |
| uploading / saved | Wird hochgeladen … / Gespeichert. |
| partial | Das Foto wurde gespeichert, der Name nicht. {{reason}} |
| errors | name, photo, permission, rate, offline and generic texts: exactly those of GB-024 (offline text reads "Nicht gespeichert. Keine Verbindung. Deine Änderungen bleiben erhalten. Bitte versuche es erneut." here) |

## Requirements

### Own profile (home)

- **FR-1** — `(app)/index` renders `OwnProfileScreen` (scrolling screen titled "Mein Profil",
  `header`, focus on mount) that loads `GET /me/profile` (`["profile"]`), `GET /me/gym-membership`
  (`["gym-membership"]`) and `GET /me/level-ratings` (`["level-ratings"]`) (authenticated). While
  loading: `StateView` loading ("Dein Profil wird geladen …"). On any failure (A2): `StateView` error
  with the load-error text and a retry button that refetches the failed queries. A response with
  `profile: null` is treated as the failure state and invalidates `["me"]`.
- **FR-2** — With data, `ProfileSummary` shows in this order: the photo (`ProfilePhoto` with the
  authorised full image, accessible name "Profilfoto von {name}", A5), the display name (section
  heading), the button "Name und Foto ändern"; a "Studio" section heading with the row "{name},
  {locationLabel}" and "Wellpass: Ja" or "Wellpass: Nein", and the button "Studio ändern"; a "Level"
  section heading with `LevelSummary` (GB-023) and the button "Level ändern"; then the link
  "Einstellungen". Each button's accessible name equals its visible text. The gym row is one text
  element.
- **FR-3** — Navigation: "Name und Foto ändern" → `(app)/profile/edit`; "Studio ändern" →
  `(app)/gym`; "Level ändern" → `(app)/levels`; "Einstellungen" → `(app)/settings`. When the user
  comes back after a save in one of those screens, the profile shows the new values (their save
  hooks invalidate the keys above; this screen refetches on focus or on invalidation).
- **FR-4** — The screen shows only what the user may see of themselves; it never shows the email,
  birth date or user id.
- **FR-4a** — Saved notice: when the route parameter `notice=saved` is present (set by GB-022
  after saving the gym or Wellpass, by GB-023 after saving the levels, and by FR-7 after saving
  name or photo; no personal data), `OwnProfileScreen` shows the status text
  "Gespeichert." at the top of the loaded profile, above the photo (role `status`, icon plus text,
  announced once). Any other value shows nothing. The notice does not move the accessibility focus
  and does not depend on the three queries beyond being shown with the loaded profile.

### Edit name and photo

- **FR-5** — `(app)/profile/edit` renders `EditProfileScreen` (`FormScreen`, "Name und Foto
  ändern") with `TextField` "Anzeigename" prefilled with the current name, hint and counter as in
  GB-024, and the photo section: the current photo (authorised source) with the status "Aktuelles
  Foto.", or the newly chosen photo with "Neues Foto gewählt." (announced once per change), the
  buttons "Neues Foto aufnehmen" and "Anderes Foto aus Galerie wählen" (permission and conversion
  behaviour exactly as in GB-024 FR-5 and FR-6, including `PermissionHint`), the primary "Speichern"
  and "Abbrechen". There is **no** control that removes the photo.
- **FR-6** — Validation: the name rules of GB-024 (`validateDisplayName`); the photo is always
  present (current or new), so no photo-required error exists. On failure: no request, the name error
  with the texts of GB-024, summary `FormError` with focus, entries kept.
- **FR-7** — Save (A3, A4): determine changes (name differs after trimming from the current name;
  a new photo was chosen). None → go back, no request. Photo changed → `PUT /me/profile/photo` with
  `form` `{photo: {uri, name:"photo.jpg", type:"image/jpeg"}}`; success → the new photo becomes the
  current one. Name changed → `PATCH /me/profile {displayName}` (trimmed). All authenticated. While
  any request is pending the primary button is `loading`, the photo buttons and the field are
  disabled, "Wird hochgeladen …" is shown when a photo is uploading. When all needed requests
  succeed: invalidate `["profile"]` and `["me"]` and navigate to `(app)/index?notice=saved`; the
  screen makes no announcement of its own (the notice of FR-4a announces "Gespeichert." once).
- **FR-8** — Errors: photo `400` (`UNSUPPORTED_FORMAT`, `TOO_LARGE`) → the texts of GB-024; the chosen
  new photo is cleared (the current photo is kept), the name edit is kept, **no** name request is
  sent; name `400` → name texts of GB-024; if the photo had succeeded before, the `FormError`
  starts with the "partial" text; `404 PROFILE_NOT_FOUND` → generic `FormError` and `["me"]` is
  invalidated; `429`, `NetworkError`, other → the texts of GB-024 (offline text as in the table).
  `FormError`s take focus; a retry is possible by pressing "Speichern" again and only sends what is
  still unsaved.
- **FR-9** — Leaving without saving ("Abbrechen", system back, header back): no request, nothing
  changes, no dialog; reopening shows the saved values.
- **FR-10** — Changing name or photo any number of times is possible; the screen adds no limit or
  waiting time (the technical upload limit of the API is reported by its text if it is ever hit).
- **FR-11** — Placeholder cleanup per A6; the `(app)/index` route file contains only an import and
  a default export.
- **FR-12** — No name, photo URI, token, gym or rating is logged, stored on the device or put into
  route parameters.

## Acceptance criteria

All tests use `renderWithProviders`, `createMockApiClient` and the Jest mocks listed in GB-024.
Fixtures: profile `{displayName:"Jörg 💪", photo:{mediaId:"m1", fullPath:"/v1/media/m1?variant=full",
thumbPath:"/v1/media/m1?variant=thumb"}}`; membership `{gym:{id:"g1", name:"Fit Studio",
locationLabel:"Nord"}, hasWellpass:true}`; ratings boxing `intermediate`, strength `pro`.

### Own profile (story AC-16; gym-membership AC-8; level-form AC-8)

- **AC-1** — (AC-16) Given the three resources load, Then `getByRole("header",{name:"Mein
  Profil"})`, the image named "Profilfoto von Jörg 💪" (role `image`), the name "Jörg 💪", the
  headings "Studio" and "Level", the texts "Fit Studio, Nord" and "Wellpass: Ja", the list rows
  "Boxen: Fortgeschritten" and "Kraft: Profi", and the controls `button` "Name und Foto ändern",
  `button` "Studio ändern", `button` "Level ändern" and `link` "Einstellungen" exist in the order of
  FR-2; Bodybuilding and Cardio do not appear; the email, user id and birth date appear nowhere;
  focus is on the title on mount.
- **AC-2** — Given `hasWellpass:false`, Then "Wellpass: Nein" is shown; given a gym name of 100
  characters at font scale 2, the row wraps completely.
- **AC-3** — (A5) Given the image source is built through `useAuthorizedImageSource` (the image
  receives `uri` `<base>/v1/media/m1?variant=full` and the `Authorization` header), When the image
  reports an error, Then `refreshAccessToken` is called once and the image is retried with the new
  token; on a second error the text "Das Foto konnte nicht geladen werden." is shown as a live region
  in place of the image.
- **AC-4** — (FR-3) Given each of the four entries, When pressed, Then the router goes to
  `(app)/profile/edit`, `(app)/gym`, `(app)/levels`, `(app)/settings` respectively.
- **AC-5** — (FR-3, gym AC-9) Given the profile is open and the mock membership now returns g2
  after `["gym-membership"]` is invalidated, Then the row shows the new gym name without
  restarting the app; likewise for the levels list after `["level-ratings"]` and for name and photo
  after `["profile"]`.
- **AC-5a** — (FR-4a, gym-membership AC-9, level-form AC-10, AC-8) Given the route `(app)/index` with `notice=saved` and
  the three resources loaded, Then the text "Gespeichert." is visible above the photo (role
  `status`, with an icon hidden from assistive technology), it is announced once, and the
  accessibility focus stays on the title; given no parameter or `notice=foo`, no such text exists
  and nothing is announced; the a11y helper reports no violation in the state with the notice at
  font scale 2.
- **AC-6** — (A2) Given the three requests pending, Then `StateView` loading "Dein Profil wird
  geladen …" with `busy`; given one of them fails (`NetworkError` or `500`), Then the error text
  "Dein Profil konnte nicht geladen werden. Prüfe dein Netz und versuche es erneut." with a button
  "Erneut versuchen", and none of the profile data is shown; pressing it refetches and shows the
  profile when all succeed; given `profile: null`, `["me"]` is invalidated and the error state is
  shown.

### Edit (story AC-17 to AC-21)

- **AC-7** — (AC-17) Given the edit screen, Then `getByRole("header",{name:"Name und Foto ändern"})`,
  `getByLabelText("Anzeigename")` with the value "Jörg 💪", the counter "6/30" as text, the current
  photo named "Profilfoto von Jörg 💪", the status "Aktuelles Foto.", buttons "Neues Foto aufnehmen",
  "Anderes Foto aus Galerie wählen", "Speichern", "Abbrechen" exist; no element has a name containing
  "entfernen" or "löschen"; focus on the title on mount.
- **AC-8** — (AC-17) Given the name changed to `"  Max  "` and no new photo, When "Speichern" is
  pressed and the mock answers `200`, Then exactly one `PATCH /me/profile {displayName:"Max"}` is
  sent and no photo request; `["profile"]` and `["me"]` are invalidated; no `announceForAccessibility`
  call is made; the route becomes `(app)/index` with the parameter `notice=saved` (no other parameter).
- **AC-9** — (AC-17) Given the name `""`, `"   "`, 31 characters and `"A\nB"`, Then no request is
  sent, the name error of GB-024 appears (announced), the summary has focus, entries are kept; given
  `"a"` and 30 emoji, it saves.
- **AC-10** — (AC-18) Given a new photo chosen from the gallery (4000×3000 asset), Then the picker
  and manipulator behave as in GB-024 AC-5 / AC-7, the status reads "Neues Foto gewählt." (announced
  once), the preview shows the new photo named "Profilfoto von Jörg 💪"; When "Speichern" is pressed,
  exactly one `PUT /me/profile/photo` with `form` `{photo:{uri, name:"photo.jpg", type:"image/jpeg"}}`
  is sent and no `PATCH`; "Wird hochgeladen …" is shown while pending; on `200` the queries are
  invalidated and the route becomes `(app)/index?notice=saved`.
- **AC-11** — (AC-18) Given both name and photo changed, Then the `PUT` is sent first and, after it
  succeeds, the `PATCH`; given the `PUT` fails with `UNSUPPORTED_FORMAT`, Then no `PATCH` is sent,
  the new photo is cleared (status "Aktuelles Foto."), the name edit stays, the photo error text of
  GB-024 is shown with focus.
- **AC-12** — (A3) Given the `PUT` succeeds and the `PATCH` fails with `400 displayName
  INVALID_CHARACTERS`, Then the `FormError` starts with "Das Foto wurde gespeichert, der Name nicht."
  and includes the name error, the current photo is now the new one, and a retry after fixing the
  name sends only the `PATCH`.
- **AC-13** — (AC-19) Given the edit screen in every state, Then no control removes the photo; the
  `PUT` is the only photo action and a photo is always present.
- **AC-14** — (AC-20) Given three saves in a row (name, photo, name), Then each sends its request
  and succeeds; no limit, waiting time or disabled state beyond the pending request appears; given
  `429` with 1,800 s the rate text "… in 30 Minuten erneut." appears.
- **AC-15** — (AC-21) Given a changed name and a new photo, When "Abbrechen" or the system back is
  used, Then no request is sent, the screen goes back, and reopening shows the saved name and photo.
- **AC-16** — (A4) Given nothing changed, When "Speichern" is pressed, Then no request is sent and
  the screen goes back.
- **AC-17** — (edge) Given `NetworkError` on save, Then "Nicht gespeichert. Keine Verbindung. Deine
  Änderungen bleiben erhalten. Bitte versuche es erneut." with focus, name and new photo kept, buttons
  enabled; a second press with a succeeding mock saves; given `500`, the generic text; given `404
  PROFILE_NOT_FOUND`, the generic text and `["me"]` invalidated.
- **AC-18** — (double tap) Given a pending save, When "Speichern" is pressed three times, Then each
  needed request is sent once.
- **AC-19** — (permissions, GB-024 reuse) Given camera denied, gallery denied and both denied, Then
  the same hints, settings button and enabled alternatives as in GB-024 AC-10 to AC-13 appear, the
  current photo stays, and no crash occurs.

### Placeholder and cross-cutting

- **AC-20** — (A6) Given the repository after this ticket, Then either `src/features/placeholder/`
  does not exist (and no `placeholder.*` i18n keys exist, GB-002's tests of its AC-11 to AC-15 are
  gone, its AC-16 config and asset test passes), or at least one route file imports it; a file-scan
  test checks exactly this invariant; `src/app/(app)/index.tsx` contains only an import and a
  default export rendering `OwnProfileScreen`, no string literals; GB-007 AC-18 passes.
- **AC-21** — (AC-A1 to A4) Given the own profile and the edit screen at font scale 2 in the states
  loading, load error, loaded, edit default, field error, photo chosen, each permission hint,
  uploading and partial error, When the a11y helper of GB-008 runs, Then no violation: all
  interactive elements have role and non-empty name containing their visible text, `minHeight` and
  `minWidth` of at least 48, no fixed `height`, `width` or `numberOfLines` (the photo uses
  `aspectRatio` / `maxWidth` only), no `allowFontScaling={false}`; images have accessible names; status
  texts are live regions; the order of elements equals FR-2 and FR-5.
- **AC-22** — Given the source, Then no `.tsx` contains a hard-coded user-visible string, colour
  literal, `allowFontScaling={false}` or an import from another feature except the exported
  `index.ts` API of `level-form` (`LevelSummary`) and the route links; every text of the table exists
  in the i18n file; `PhotoPicker` changes are additive (all GB-024 tests still pass); `npm run lint -w
  @gymbro/mobile` and `npm test -w @gymbro/mobile` exit 0; no new dependency.
- **AC-23** — Given a full run, Then no `console.*` call, storage mock write, route parameter or
  thrown message contains the name, a photo URI, a token, a gym or a rating.

## Edge cases

| Case | Expected |
|---|---|
| Name with only emoji | Valid if 1 to 30 code points (GB-024 model) |
| Photo refused by the server | Message, new photo cleared, current kept (AC-11) |
| Photo saved, name refused | Partial message, retry sends only the name (AC-12) |
| Offline while saving | Message; entries kept; retry (AC-17) |
| Double tap | One request per change (AC-18) |
| Image fails to load (expired token) | One retry with refreshed token, then text (AC-3) |
| Profile resources fail to load | One error state with retry (AC-6) |
| User opens edit, leaves, reopens | Saved values only (AC-15) |
| Removing the photo | Impossible (AC-13) |
| Gym or levels changed elsewhere | Profile shows new values on return (AC-5) |
| Permissions denied | Hints and alternatives (AC-19) |
| 200 % font, landscape, screen reader, switch | Per AC-21; device rendering belongs to the pre-release audit |
| Reduce motion | No animation |

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG):** 1.1.1 images have names, no alt text asked (AC-1, AC-7);
  1.3.1 / 4.1.2 headings, list, buttons and links with names containing their visible text (AC-1,
  AC-21); 1.3.2 / 2.4.3 order and focus (AC-1, AC-7); 1.4.1 not by colour alone (kit); 1.4.3 token
  contrast; 1.4.4 / 1.4.10 200 % font and no fixed sizes (AC-2, AC-21); 2.1.1 / 2.4.7 keyboard,
  switch, visible focus (kit); 2.5.3 label in name; 2.5.5-equivalent 48 touch size (AC-21); 3.3.1 /
  3.3.3 errors in text with suggestion (AC-9, AC-11, AC-12); 4.1.3 status messages ("Gespeichert." announced once by the notice, AC-5a,
  photo status, photo load error, AC-3, AC-8, AC-10). Automated a11y check per screen state.
- **Security:** authenticated calls only; the token is only sent to the configured API origin
  (GB-024 FR-10); no sensitive value stored or logged (AC-23).
- **Privacy (GDPR):** the screen shows only the user's own data; email and birth date never appear
  (AC-1); nothing persisted on the device; the Wellpass status is shown only to the owner here.
- **Performance:** the screen renders in under 300 ms in the Jest environment with fixtures (pass
  bound 1 s); the profile thumbnail variant is not needed here (full image only).
- **Compatibility:** iOS and Android on Expo SDK 58; German only.

## Out of scope

- Other users' profiles, swipe, tab navigation, notifications (M2 and later).
- Removing the photo or the profile, bio and other fields, crop and photo editing (A8).
- Account settings content (GB-021), gym and level screens (GB-022, GB-023).
- Real API calls, Maestro flows, HTML preview and visual polish.
- Pre-release manual accessibility audit.

## Test expectations

- Component tests (RNTL, `renderWithProviders`, mocked client and Expo modules, router utilities,
  fake timers): AC-1 to AC-19, AC-21, AC-23.
- File and command checks: AC-20, AC-22. Each test name contains its AC id.
- No manual tests.

## Changelog

- 2026-12-11: aligned with Kübra's wording / preview round 2 (name/photo save navigates to `(app)/index?notice=saved` instead of announcing; the notice also serves GB-023: FR-4a, FR-7, AC-5a, AC-8, AC-10).
- 2026-12-11: aligned with preview findings (own profile shows the visible, announced notice "Gespeichert." for `notice=saved`, FR-4a, AC-5a; GB-025 owns the notice, GB-022 passes the parameter).
