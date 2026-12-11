---
ticket_id: GB-024
feature: profile
type: feature
area: frontend
touched_services: [mobile]
depends_on: [GB-007, GB-008]
status: approved # approved under D15 (team decides Stage A; Kübra merges PRs), 2026-12-11
---

# GB-024 — Profile setup screen: display name, photo, permissions, upload

> Sources: `docs/features/profile/story.md` (AC-1 to AC-12, AC-14, AC-A1 to AC-A4, edge cases),
> `design.md` ("Frontend", "UI structure", API contract of `POST /v1/me/profile`, "Risks"),
> backlog D1, D20, D23. Builds on GB-007 (client with `form`, `ensureAccessToken`,
> `refreshAccessToken`, guards, mock utilities) and GB-008. Built against the contract with a
> **mocked API client**; picker and manipulator are mocked in tests.

## Goal

At the last onboarding step a new user enters a display name, chooses exactly one photo from the
camera or the gallery, sees it before continuing, and saves both. Permission refusals lead to a
clear way forward, never a dead end or a crash. After saving, onboarding is complete and the user
lands on the app home. The pieces built here (photo picker, permission hint, profile photo,
display-name rules, authorised image source) are reused by the own-profile screens (GB-025).

## Scope

- `features/profile/`: `screens/ProfileSetupScreen`, `components/PhotoPicker`,
  `components/PermissionHint`, `components/ProfilePhoto`, `model/display-name.ts`,
  `hooks/usePickPhoto`, `hooks/useCreateProfile`, `api/profile.api.ts` (create), i18n keys, tests.
- `shared/api/useAuthorizedImageSource` (used by GB-025 and later M2 cards).
- Install `expo-image-picker`, `expo-image-manipulator`, `expo-image` (approved) with the peers
  `npx expo install` requires (recorded as in GB-002 FR-17); German permission texts in the app
  config plugin entries.
- Route `(onboarding)/profile` renders the screen (import-and-render only).

## Assumptions

1. **A1** — **Crop is open (team decision D15, 2026-12-11).** The server keeps the aspect ratio.
   This ticket neither crops nor offers an editing step: `allowsEditing` is off and the preview
   shows the whole photo without distortion (`contentFit="contain"` in a bounded box). When the
   HTML preview decides on a square crop, a follow-up ticket changes only the picker options and
   the preview component.
2. **A2** — The client always converts the chosen photo to JPEG with its longest edge at most 1080
   px (never enlarged) and quality 0.8 before upload (HEIC and other formats become JPEG here). The
   current `expo-image-manipulator` API of Expo SDK 58 is used as documented for that version; if its
   documented API differs from the design wording, the developer records the finding in
   `docs/shared/knowledge/`.
3. **A3** — A photo chosen but not saved, and a typed name, are lost if the app closes (story
   assumption 2); nothing is persisted locally.
4. **A4** — A server refusal of the photo (`UNSUPPORTED_FORMAT`, `TOO_LARGE`) clears the chosen
   photo on screen (it cannot be used), keeps the name, and shows the message; the user picks
   another one.
5. **A5** — `409 PROFILE_EXISTS` (the profile was created already, for example by a double submit
   from another request) is treated as success: `["me"]` is invalidated and the guard moves on.
6. **A6** — Upload progress is indeterminate: the button is busy and a status text "Wird
   hochgeladen …" is shown (no library for progress events).
7. **A7** — Texts are drafts (German, i18n keys `profile.setup.*`); Kübra reviews them in the PR.
8. **A8** — Temporary image files created by the picker and the manipulator stay in the OS cache;
   the app does not delete them (no file-system package is approved).
9. **A9** — The rate limit of 30 uploads per hour (API, GB-016 A3) is a technical limit; the app
   shows the rate-limit text if it is hit and has no own limit.

## Texts (German)

| Key | Text |
|---|---|
| title | Dein Profil |
| privacy text (visible) | Anderen wird nur dein Anzeigename gezeigt. Dein vollständiger Name bleibt unsichtbar. Du kannst einen Vornamen oder einen Spitznamen nehmen. |
| name label / hint / counter | Anzeigename / 1–30 Zeichen / {{count}}/30 |
| photo section heading | Dein Foto |
| photo status | Kein Foto gewählt. / Foto gewählt. |
| photo buttons (none chosen) | Foto aufnehmen · Aus Galerie wählen |
| photo buttons (chosen) | Neues Foto aufnehmen · Anderes Foto aus Galerie wählen |
| photo accessible name | Profilfoto von {{name}} (without a name: Profilfoto) |
| primary / uploading | Speichern / Wird hochgeladen … |
| name errors | required: Bitte gib einen Anzeigenamen ein. · long: Der Anzeigename darf höchstens 30 Zeichen lang sein. · chars: Der Anzeigename darf keine Zeilenumbrüche oder Steuerzeichen enthalten. |
| photo errors | required: Bitte wähle ein Foto. · unsupported: Dieses Foto wird nicht unterstützt. Bitte wähle ein anderes Foto (JPEG, PNG oder WebP). · large: Das Foto ist zu groß. Bitte wähle ein kleineres Foto. · process: Das Foto konnte nicht verarbeitet werden. Bitte wähle ein anderes Foto. |
| summary | Bitte korrigiere die markierten Angaben. |
| permission camera denied | Ohne Kamerazugriff kannst du kein Foto aufnehmen. Du kannst stattdessen ein Foto aus der Galerie wählen. |
| permission gallery denied | Ohne Zugriff auf deine Fotos kannst du kein Foto aus der Galerie wählen. Du kannst stattdessen ein Foto aufnehmen. |
| permission both denied | Für GymBros brauchst du ein Profilfoto. Erlaube den Zugriff auf Kamera oder Fotos in den Einstellungen. |
| settings button / settings error | Einstellungen öffnen / Die Einstellungen konnten nicht geöffnet werden. |
| save errors | offline: Nicht gespeichert. Keine Verbindung. Deine Angaben und dein Foto bleiben erhalten. Bitte versuche es erneut. · generic: Nicht gespeichert. Bitte versuche es später erneut. · rate (≥ 60 s): Zu viele Versuche. Bitte versuche es in {{minutes}} Minuten erneut. · rate (< 60 s): Zu viele Versuche. Bitte versuche es in {{seconds}} Sekunden erneut. |
| permission plugin texts (app config) | camera: GymBros braucht Zugriff auf die Kamera, damit du ein Profilfoto aufnehmen kannst. · photos: GymBros braucht Zugriff auf deine Fotos, damit du ein Profilfoto auswählen kannst. |

## Requirements

### Display-name model

- **FR-1** — `model/display-name.ts` (pure) exposes `normalizeDisplayName(raw)` (trim leading and
  trailing Unicode whitespace with `String.prototype.trim`), `countCodePoints(name)`
  (`[...name].length`), and `validateDisplayName(raw)` returning `null` or one of `"required"`
  (empty after trim), `"long"` (more than `DISPLAY_NAME_MAX_LENGTH` code points), `"chars"`
  (contains a Unicode control character, category Cc, or U+2028 / U+2029). Rules equal the server's
  (GB-016 A1); limits come from `@gymbro/shared`. Emoji, umlauts and any letters are valid.

### Screen

- **FR-2** — `ProfileSetupScreen` is a `FormScreen` titled "Dein Profil" with `StepHeader` of
  GB-008 (`step: 4`, `total: 4`, label "Profil") above the title and, in order: the privacy
  text (visible), `TextField` "Anzeigename" (hint, counter text `{{count}}/30` using
  `countCodePoints` of the trimmed value, `autoCapitalize="words"`, `textContentType="nickname"`),
  the photo section (heading "Dein Foto", `PhotoPicker`, `PermissionHint` when relevant), the primary
  button "Speichern". No back to earlier steps.
- **FR-3** — `PhotoPicker`: shows the chosen photo (`ProfilePhoto` with the local file URI) or an
  empty state, a status text ("Kein Foto gewählt." / "Foto gewählt.", live region, announced once
  per change), and two buttons (`secondary`) with the labels of the table for the none / chosen
  state. Exactly one photo is held; choosing again replaces the previous choice. The buttons are
  disabled while an upload is pending.
- **FR-4** — `ProfilePhoto`: renders an `expo-image` (`contentFit="contain"`, A1) with role `image`,
  accessible name "Profilfoto von {name}" using the trimmed name when it is not empty, otherwise
  "Profilfoto"; the user is never asked for alt text.
- **FR-5** — `usePickPhoto` (camera and gallery):
  - camera: `requestCameraPermissionsAsync`, when granted `launchCameraAsync` (images only,
    `allowsEditing` false); gallery: `requestMediaLibraryPermissionsAsync` and
    `launchImageLibraryAsync` (images only, one asset, `allowsEditing` false), requesting the
    permission before launching;
  - a cancelled picker changes nothing and shows no error;
  - a chosen asset is converted to JPEG, longest edge at most 1080 px, quality 0.8, never enlarged
    (A2); the converted file's URI, width and height replace the held photo; if the conversion
    throws, the previous photo stays and the "process" photo error is shown.
- **FR-6** — Permission refusal: camera denied → `PermissionHint` "permission camera denied"; gallery
  denied → "permission gallery denied"; both denied (each at least once refused in this session)
  → "permission both denied" instead of the two single hints. The hint is shown as an alert (role
  `alert`, announced once), has a button "Einstellungen öffnen" that calls `Linking.openSettings()`
  (a rejection shows "Die Einstellungen konnten nicht geöffnet werden." in a live region), and the
  other source's button stays enabled. A later grant (after the user returns from the settings and
  presses a button again) removes that source's hint. The app neither crashes nor blocks; with
  both denied the user can still retry either button.
- **FR-7** — Validation on submit: name by `validateDisplayName` (texts "name errors"), photo
  required ("photo errors required"). On failure no request is sent, the field errors appear next
  to the name and the photo section (announced), the summary `FormError` with the same details
  takes the accessibility focus, all entries stay.
- **FR-8** — Upload: `POST /me/profile` once (authenticated) with `form` = `FormData` entries
  `displayName` (the trimmed name) and `photo` (`{uri, name: "photo.jpg", type: "image/jpeg"}`);
  while pending the primary button is `loading`, the status text "Wird hochgeladen …" is shown (live
  region, announced once, A6), the photo buttons and the name field are disabled; further presses
  send nothing. On `201` invalidate `["me"]` and `["profile"]`; the guard of GB-007 then leads to
  the app home (no own navigation).
- **FR-9** — Error mapping: `400` `displayName` `REQUIRED` / `TOO_LONG` / `INVALID_CHARACTERS` →
  name texts required / long / chars; `photo` `REQUIRED` → "Bitte wähle ein Foto."; `UNSUPPORTED_FORMAT`
  and `TOO_LARGE` → their photo texts and the photo is cleared (A4); `409 PROFILE_EXISTS` → success
  path (A5); `429` → rate text with minutes rounded up or seconds from `retryAfterSeconds`;
  `NetworkError` → "offline" `FormError` (name and photo kept); other → "generic" `FormError`.
  `FormError`s take focus.
- **FR-10** — `shared/api/useAuthorizedImageSource(path)`: for a server path such as
  `/v1/media/<id>?variant=full` returns an `expo-image` source `{uri, headers: {Authorization:
  "Bearer <token>"}}` where `uri` is the path resolved against the configured API base URL with
  `new URL(path, baseUrl)` (the path's `/v1/...` replaces the base path, so no double `/v1`), and
  the token comes from `ensureAccessToken()`; while no token is available it returns `null`. It
  returns a function `retry()` that calls `refreshAccessToken()` and updates the source; consumers
  call it once when the image fails to load. A `path` that is absolute with another origin (not
  starting with `/`) is rejected (returns `null`) so the token cannot be sent to another host.
- **FR-11** — App config: the `expo-image-picker` plugin entry in `app.json` / `app.config.ts` has
  the German `cameraPermission` and `photosPermission` texts of the table and
  `microphonePermission: false`; GB-002's config test (its AC-16) still passes.
- **FR-12** — No photo URI, name, or token is logged, stored or put into route parameters; the
  held values live in component state until saved.
- **FR-13** — Dependencies: only the three approved packages and their `npx expo install` peers
  (recorded as in GB-002 FR-17); any other new package is a blocker.

## Acceptance criteria

All tests use `renderWithProviders`, `createMockApiClient`, and Jest mocks of
`expo-image-picker`, `expo-image-manipulator`, `expo-image` (rendered as a host component with
props), `Linking` and `AccessibilityInfo`.

### Model (unit)

- **AC-1** — (AC-2, AC-3) Given names, Then: `"a"` and a 30-letter name → valid; 30 emoji → valid
  (30 code points); `"a".repeat(31)` and 31 emoji → `"long"`; `""`, `"   "`, a tab-only and a
  no-break-space-only name → `"required"`; `"A\nB"`, `"A\u0000B"`, a name with U+2028 → `"chars"`;
  `"  Jörg 💪  "` → valid and normalised to `"Jörg 💪"`; the counter value for `"Jörg 💪"` is 6.

### Structure and onboarding behaviour (story AC-1, AC-4, AC-5, AC-A1 to AC-A4)

- **AC-2** — (AC-1, AC-4) Given the screen, Then `getByRole("header",{name:"Dein Profil"})`, the
  privacy text visible, `getByLabelText("Anzeigename")`, the hint "1–30 Zeichen" and the counter
  "0/30" as text, a section heading "Dein Foto", the status "Kein Foto gewählt.", buttons "Foto
  aufnehmen" and "Aus Galerie wählen", and `getByRole("button",{name:"Speichern"})` exist in this
  order; focus is on the title on mount; the text "Schritt 4 von 4: Profil" is visible above the
  title (GB-008 `StepHeader`).
- **AC-3** — (AC-A1) Given typing `"Jörg 💪"`, Then the counter reads "6/30" and the label stays
  visible; typing a 31st character shows the "long" error on submit but the field is never cut
  (no `maxLength`).
- **AC-4** — (AC-2, AC-3) Given submit with `""`, `"   "`, 31 characters and `"A\nB"`, Then no
  request is sent, the matching name error of the table appears next to the field (announced), the
  summary has focus and the other entries stay; given `"Jörg 💪"` and `"a"`, no name error.

### Photo choice (story AC-5, AC-7, AC-A2, AC-A3)

- **AC-5** — (AC-5, AC-7) Given the camera button, When pressed and the mocks return permission
  granted and an asset 4000×3000 JPEG, Then `requestCameraPermissionsAsync` and
  `launchCameraAsync({mediaTypes images, allowsEditing: false})` were called, the manipulator was
  called to produce a JPEG with longest edge 1080 and quality 0.8, the preview is shown, the status
  reads "Foto gewählt." (announced once), and the buttons now read "Neues Foto aufnehmen" and
  "Anderes Foto aus Galerie wählen".
- **AC-6** — (AC-5, AC-7) Given the gallery button and an asset, Then the same with
  `launchImageLibraryAsync` (one asset); given a second choice, the previous photo is replaced
  (exactly one photo is held and one preview is rendered).
- **AC-7** — (A2) Given assets of 500×300, 1080×1080, 3000×4000 and a HEIC asset, Then the
  manipulator is asked for no enlargement for the first two, longest edge 1080 for the third, and a
  JPEG output for all; the held photo has the converted URI.
- **AC-8** — (edge) Given the picker returns `canceled: true`, Then nothing changes and no error or
  announcement appears; given the manipulator throws, Then the previous photo stays and "Das Foto
  konnte nicht verarbeitet werden. Bitte wähle ein anderes Foto." is shown (alert).
- **AC-9** — (A1, AC-A3) Given a chosen photo and the name `"Jörg"`, Then the preview has role
  `image`, accessible name "Profilfoto von Jörg", `contentFit` is `contain`, and no input for alt
  text exists; with an empty name the name is "Profilfoto"; the name updates when the name is edited.

### Permissions (story AC-10 to AC-12)

- **AC-10** — (AC-10) Given the camera permission is denied, Then the camera hint text is shown as
  an alert (announced once), "Einstellungen öffnen" is present and calls `Linking.openSettings`
  once when pressed, the gallery button is enabled, and no exception or blocked screen occurs;
  pressing the gallery button works normally.
- **AC-11** — (AC-11) Given the gallery permission is denied, Then the gallery hint text, the same
  settings button, and the camera button enabled.
- **AC-12** — (AC-12) Given both denied (each pressed once and refused), Then only the "both
  denied" hint ("Für GymBros brauchst du ein Profilfoto. Erlaube den Zugriff auf Kamera oder Fotos
  in den Einstellungen.") is shown with the settings button; both photo buttons stay enabled; when
  the mock later returns granted for the camera and a photo is chosen, the hint disappears.
- **AC-13** — (AC-10) Given `Linking.openSettings` rejects, Then "Die Einstellungen konnten nicht
  geöffnet werden." is shown in a live region and the screen remains usable.

### Submit and upload (story AC-6, AC-8, AC-14, edge cases)

- **AC-14** — (AC-6) Given a valid name and no photo, When "Speichern" is pressed, Then no request
  is sent, "Bitte wähle ein Foto." appears in the photo section (announced), the summary lists it
  and has focus, the name stays.
- **AC-15** — (AC-8) Given `"  Jörg 💪  "` and a chosen photo, When "Speichern" is pressed, Then
  exactly one `POST /me/profile` is sent via `form` with `displayName` `"Jörg 💪"` and `photo`
  `{uri:<converted uri>, name:"photo.jpg", type:"image/jpeg"}`; during the request the button is
  `busy` and `disabled`, "Wird hochgeladen …" is shown and announced once, the two photo buttons and
  the name field are disabled; on `201` `["me"]` and `["profile"]` are invalidated and, with `GET
  /me` mocked as `nextOnboardingStep:null`, the route ends at `/`.
- **AC-16** — (double tap) Given a pending upload, When "Speichern" is pressed three times, Then one
  request is sent.
- **AC-17** — (AC-14) Given `400` with `photo` `UNSUPPORTED_FORMAT`, Then "Dieses Foto wird nicht
  unterstützt. Bitte wähle ein anderes Foto (JPEG, PNG oder WebP)." with focus, the photo is
  cleared (status "Kein Foto gewählt."), the name is kept, the buttons are enabled again; with
  `TOO_LARGE` the "large" text; with `displayName` `TOO_LONG` / `INVALID_CHARACTERS` / `REQUIRED` the
  name texts next to the field and the photo kept.
- **AC-18** — (edge) Given `409 PROFILE_EXISTS`, Then the queries are invalidated and, with `GET
  /me` mocked as `null` step, the route ends at `/`; no error is shown.
- **AC-19** — (edge) Given `NetworkError`, Then "Nicht gespeichert. Keine Verbindung. Deine Angaben
  und dein Foto bleiben erhalten. Bitte versuche es erneut." with focus, name and photo kept, buttons
  enabled; a second press with a succeeding mock saves; given `500`, the generic text; given `429`
  with 1,200 s, "Zu viele Versuche. Bitte versuche es in 20 Minuten erneut." and with 45 s "… in
  45 Sekunden erneut.".
- **AC-20** — (AC-9, A3) Given the screen unmounts and mounts again, Then name and photo are empty
  (nothing persisted); the secure-store and AsyncStorage mocks have no write of name or photo.

### Authorised image source (FR-10)

- **AC-21** — Given base URL `https://api.example.com/v1`, path `/v1/media/abc?variant=thumb` and a
  token `T`, When `useAuthorizedImageSource` runs, Then it returns `{uri:
  "https://api.example.com/v1/media/abc?variant=thumb", headers:{Authorization:"Bearer T"}}`
  (no double `/v1`); with no token it returns `null`; given path `https://evil.example/x` or
  `//evil.example/x`, it returns `null`; `retry()` calls `refreshAccessToken` once and the source then
  carries the new token.

### Accessibility and cross-cutting (story AC-A1 to AC-A4)

- **AC-22** — (AC-A1 to A4) Given the screen at font scale 2 in the states empty, errors shown,
  photo chosen, each permission hint, uploading and upload error, When the a11y helper of GB-008
  runs, Then no violation: all interactive elements (text field, two photo buttons, settings button,
  primary button) have role and non-empty name, `minHeight` and `minWidth` at least 48, no fixed
  `height`, `width` or `numberOfLines` (the preview box uses `aspectRatio`/`maxWidth` only), no
  `allowFontScaling={false}`; the preview image has an accessible name; the status texts are live
  regions; focus order is the order of AC-2.
- **AC-23** — (FR-11) Given the app config, Then the `expo-image-picker` plugin entry has the two
  German texts of the table and `microphonePermission: false`; GB-002's config test passes.
- **AC-24** — Given the route file `(onboarding)/profile`, Then it contains only an import and a
  default export rendering `ProfileSetupScreen`, no string literals; GB-007 AC-18 passes.
- **AC-25** — Given the source, Then no `.tsx` contains a hard-coded user-visible string, colour
  literal, `allowFontScaling={false}`, or import from another feature; every text of the table
  exists in the i18n file; the feature exports `PhotoPicker`, `PermissionHint`, `ProfilePhoto`,
  `usePickPhoto`, `display-name` model and `ProfileSetupScreen` through `index.ts` (GB-025 reuses
  them); the allowlist test of GB-002 AC-20 lists exactly the three packages and their recorded
  peers; `npm run lint -w @gymbro/mobile` and `npm test -w @gymbro/mobile` exit 0.
- **AC-26** — Given a full run, Then no `console.*` call, storage mock write, route parameter or
  thrown message contains the name, a photo URI or a token.

## Edge cases

| Case | Expected |
|---|---|
| Name only emoji or special characters | Valid if 1 to 30 code points (AC-1) |
| Name looks like a full name | Allowed (D1) |
| No camera on the device / permission denied | Gallery path and hint (AC-10) |
| Camera and gallery both denied | Clear text and settings button, retry possible (AC-12) |
| Picker cancelled | No change (AC-8) |
| Very large photo | Resized on the client (AC-7); server limit message if still too large (AC-17) |
| HEIC / other format | Converted to JPEG before upload (AC-7) |
| Portrait, landscape, square | Shown without distortion (AC-9); no crop (A1) |
| Upload fails halfway / offline | Message, entries kept, retry (AC-19) |
| Double tap on save | One upload (AC-16) |
| App closed before saving | Entries lost; guard returns here (A3, AC-20) |
| Account without camera and gallery access | Cannot finish onboarding; accepted (story assumption 4) |
| Upload limit reached (technical) | Rate text (AC-19) |
| 200 % font, landscape, screen reader, switch control | Per AC-22; device rendering belongs to the pre-release audit |
| Reduce motion | No animation used |

## Quality requirements

- **Accessibility (WCAG 2.1 AA / BFSG):** 1.1.1 the photo has a name from the display name, no alt
  text asked (AC-9); 1.3.1 / 4.1.2 labelled field, labelled buttons, status text says whether a photo
  is set (AC-2, AC-5); 1.3.5 `textContentType`; 1.4.1 errors by icon, text and border (GB-008); 1.4.3
  token contrast; 1.4.4 / 1.4.10 200 % font and no fixed sizes (AC-22); 2.1.1 / 2.4.7 keyboard and
  switch with visible focus (roles from GB-008); 2.4.3 order and focus management (AC-2, AC-14);
  2.5.3 label in name; 2.5.5-equivalent 48 touch size (AC-22); 3.3.1 / 3.3.3 errors in text with
  suggestion (AC-4, AC-14, AC-17); 4.1.3 status messages (photo status, uploading, permission
  hints, AC-5, AC-10, AC-15). Automated a11y check on every state.
- **Security:** only authenticated calls; the token is attached only to paths of the configured API
  origin (AC-21); no values in logs, params or storage (AC-26); the client re-encodes to JPEG, the
  server remains the authority.
- **Privacy (GDPR):** only the display name and one photo are collected (D1, D23); the privacy text
  tells the user what others see (AC-2); nothing is persisted on the device by the app; permission
  texts say why access is needed (AC-23); the user can refuse access and still use the other source.
- **Performance:** a 12 MP photo is converted to at most 1080 px and about 0.8 quality, so the upload
  is a few hundred KB (asserted through the manipulator call arguments, AC-5, AC-7); the screen
  renders in under 300 ms in the Jest environment (pass bound 1 s).
- **Compatibility:** iOS and Android on Expo SDK 58; HEIC handled by conversion; German only.

## Out of scope

- The own profile and editing (GB-025); the API (GB-016); viewing other users' profiles (M2).
- Cropping or any editing step (A1), filters, several photos, removing the photo, bio or other
  fields, an image content check, upload progress bar.
- Deleting temporary files (A8); background upload; retry queue.
- Real API calls, Maestro flows, HTML preview and visual polish.
- Pre-release manual accessibility audit and tests on real cameras and permission dialogs.

## Test expectations

- Unit: `display-name` (AC-1), `useAuthorizedImageSource` (AC-21).
- Component tests (RNTL, `renderWithProviders`, mocked client, picker, manipulator, image, `Linking`,
  `AccessibilityInfo`, fake timers where needed): AC-2 to AC-20, AC-22, AC-26.
- File and command checks: AC-23 to AC-25. Each test name contains its AC id.
- No manual tests.

## Changelog

- 2026-12-11: aligned with preview findings (setup screen uses `StepHeader` "Schritt 4 von 4", FR-2, AC-2).
