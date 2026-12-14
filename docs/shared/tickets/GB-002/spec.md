---
ticket_id: GB-002
feature: shared
type: feature
area: frontend
touched_services: [mobile, shared]
depends_on: []
status: approved
---

# GB-002 — Expo app skeleton `apps/mobile`

> Shared infrastructure ticket, no feature story. Runs in parallel to GB-001 (API tests) and
> comes before the first feature B-01 (account). Sources: ADR `2026-12-09-tech-stack.md`
> (decision, approved libraries, addendum), `docs/architecture.md` §3, §6, §7,
> `docs/styleguide.md` §2, §5 to §8.

## Goal

`apps/mobile` is a working Expo app inside the npm workspaces. It builds, lints, type-checks and
tests green for all workspaces, locally and in the clan Docker validation. It shows one
placeholder screen with the GymBros logo in the dark theme built from the semantic tokens of the
styleguide. Folder structure, configuration, theme, lint rules and test setup (including an
automated accessibility check) are in place so that B-01 can start with a feature folder only.

The ticket delivers no feature: no login, no navigation beyond one screen, no API calls.

Every acceptance criterion of this ticket is checked automatically in the headless clan run
(Jest / RNTL, lint, or a command with exit code). There is no manual check (decision of Kübra,
2026-12-10).

## Assumptions

Recorded because the inputs do not fix them. Open ones are listed under "Open questions".

1. **A1** — `packages/shared` exports nothing yet (`export {}`). To prove the link, this ticket
   adds exactly one contract constant, `API_VERSION_PREFIX = "/v1"` (architecture §6: REST under
   `/v1`), and the app uses it to build the API URL (FR-6). No other change to `packages/shared`.
   This is why `shared` is in `touched_services` next to `mobile` (decided 2026-12-10).
2. **A2** — The `mobile` entries in `validate.commands` of `.agentic/workflow.yaml` and the
   `mobile` service in `.agentic/docker/compose.yml` exist before this ticket runs. A separate
   chore creates them, because clan reads `.agentic/workflow.yaml` from the main working
   directory, not from the ticket worktree (decided 2026-12-10). This ticket does not create
   them; it may refine them (FR-12).
3. **A3** — `packages/shared` is ESM and consumed from its build output (`dist/`). A clean
   checkout needs `@gymbro/shared` built before the app is type-checked, tested or bundled.
4. **A4** — The placeholder screen is the only content of the app. It lives in the temporary
   feature folder `src/features/placeholder/`. The slug `placeholder` is a temporary exception to
   the slugs of architecture §3 (decided 2026-12-10); B-01 or the first feature that provides a
   start screen deletes it.
5. **A5** — The screen text is German, comes from i18n keys (architecture §6: German only,
   keys from day one) and reads: "Die App wird gerade aufgebaut." The logo carries the name.
6. **A6** — The placeholder has no interactive element. The touch-target rule (48) is therefore
   covered by the theme token (AC-7) and by a test that proves there is nothing interactive
   (AC-12), not by a button invented for the test (decided 2026-12-10).
7. **A7** — The app is started during development with Expo Go via `npx expo start`. A
   development build (`expo-dev-client`) is not installed here; the first ticket that needs a
   native module adds it.
8. **A8** — App icon and Android adaptive icon are not part of this ticket (the 1024 px asset cut
   needs a design step). The splash uses the logo unchanged on black (styleguide §8).
9. **A9** — `npm run build` of the app means a JavaScript bundle export for `ios` and `android`
   with `expo export` (no native build, no store build, no web).
10. **A10** — Peer packages (decided 2026-12-10): approved are exactly the peer packages that
    `npx expo install` requires for the already approved packages (`expo`, `expo-router`,
    `react-native-safe-area-context`, `i18next`, `react-i18next`, `jest-expo`,
    `@testing-library/react-native`), nothing beyond, with one explicit addition: `@types/react`
    in the version that matches Expo SDK 58 (decided by Kübra, 2026-12-10). `@types/react` is
    allowed and does not trigger a blocker. The exact list with versions is not known before
    installation; the developer records it (FR-17).
11. **A11** — No deviation from `docs/architecture.md` §7. §7 and the ADR
    `2026-12-10-no-manual-tests-in-tickets.md` require only automated checks for this ticket; the
    one manual a11y audit runs before the first release and is not part of this ticket.

## Requirements

### Functional

- **FR-1** — `apps/mobile` must be an npm workspace named `@gymbro/mobile`, private, matched by
  the root `workspaces` entry `apps/*`.
- **FR-2** — The app must use Expo SDK 58 (the `expo` package resolves to major 58 in
  `package-lock.json`), TypeScript with `strict: true` and Expo Router. Only the platforms `ios`
  and `android` are configured; web is not.
- **FR-3** — The app must follow the layout of architecture §3: `src/app/` (routes only),
  `src/features/<slug>/`, `src/shared/{ui,api,config,i18n,theme,lib}/`, `src/providers/`. Empty
  folders are kept with a `.gitkeep`. The route `src/app/index.tsx` must contain only the import
  and rendering of the placeholder screen: no styles, no hooks, no string literals shown to users.
- **FR-4** — The app must import `API_VERSION_PREFIX` from `@gymbro/shared`, and
  `packages/shared` must export it (A1). The import must work in the Jest run and in the bundle
  export.
- **FR-5** — The app must read the API base URL only in `src/shared/config`, from the environment
  variable `EXPO_PUBLIC_API_BASE_URL`. No other file may read `process.env`.
- **FR-6** — The config module must expose the API URL as base URL (without trailing slash)
  followed by `API_VERSION_PREFIX`.
- **FR-7** — The config module must reject an invalid base URL at start (module load) by throwing
  an `Error` whose message names `EXPO_PUBLIC_API_BASE_URL` and does not contain the rejected
  value. A base URL is valid only if all of the following hold; everything else is invalid,
  including a variable that is missing, empty or only whitespace:
  1. Scheme is `https`; `http` is accepted only when `__DEV__` is true.
  2. Host is exactly one of (a single trailing dot after the host name or IPv4 address is allowed):
     - a DNS host name: dot-separated labels of ASCII letters, digits and hyphens; no label
       starts with `xn--`; the last label must not look like a number (all decimal digits, or
       `0x`/`0X` followed by zero or more hex digits), because such a host is read as IPv4
       (`a.0x10` is invalid);
     - an IPv4 address in dotted-decimal form: exactly four decimal parts, each 0–255, no leading
       zeros (`0` is allowed, `01` is not); no octal and no hexadecimal forms;
     - an IPv6 address in brackets, in RFC 4291 text form; an embedded IPv4 tail follows the IPv4
       rule above (no leading zeros, so `[::01.2.3.4]` is invalid).
  3. Optional port: decimal, 1–65535.
  4. Optional path.
  Internationalised host names (IDNA / Punycode, any non-ASCII character, any label starting with
  `xn--`) are out of scope and rejected; the app does not validate them.
- **FR-8** — `apps/mobile/.env.example` must document the variable with a comment and an example
  value that is not a secret; `apps/mobile/.env` must be ignored by git.
- **FR-9** — The theme in `src/shared/theme` must define every semantic colour token of
  styleguide §2 (15 tokens) with the exact values of that table, the spacing tokens `space.1..8`,
  the radii and `size.touch.min = 48` of §7. It is the only place with colour literals. There is
  no light theme.
- **FR-10** — ESLint for the app must reuse `eslint/team-rules.mjs` (clean-code rules, test
  overrides, `appBoundaries`) and additionally forbid, as errors: (a) colour literals (hex, `rgb(`,
  `rgba(`, `hsl(`) in `src/` outside `src/shared/theme/`, (b) `allowFontScaling={false}`, (c)
  `maxFontSizeMultiplier` with a value below 2, (d) the `react-hooks` rules of the approved list.
- **FR-11** — The app must show exactly one screen at route `/`: the logo as image with
  accessible name "GymBros" and the text "Die App wird gerade aufgebaut." (A5), on
  `color.bg.default`, text in `color.text.primary`, vertically and horizontally centred, with
  `space.4` screen padding. The logo file is `apps/Logo.jpeg` moved unchanged (identical bytes) to
  `apps/mobile/assets/`; `apps/Logo.jpeg` must no longer exist.
- **FR-12** — Clan validation must cover the app. The `mobile` service in
  `.agentic/docker/compose.yml` and the entries `validate.commands.mobile.test` and `.lint` in
  `.agentic/workflow.yaml` exist before this ticket runs (A2). They must have the same base as
  the `api` and `shared` entries: the service uses the same base as `api` and `shared`, with
  `/workspace/apps/mobile/node_modules` as anonymous volume; each command starts with `npm ci`
  and `npm run build:shared`. This ticket may refine these entries only where the app
  validation fails. The `shared` and `api` entries must keep working.
- **FR-13** — The `package.json` of the app must have the scripts `lint` (`eslint . && tsc
  --noEmit`), `typecheck`, `test` and `build` (A9), so the root scripts `lint`, `typecheck`,
  `test` and `build` (`--workspaces --if-present`) include the app.
- **FR-14** — `apps/mobile/README.md` must describe: purpose, prerequisites (Node 26),
  environment variable setup, start command, the scripts (`lint`, `typecheck`, `test`, `build`),
  the folder structure, and where tokens and the logo live. `docs/onboarding.md` §2 must add the
  steps to copy `apps/mobile/.env.example` and to start the app.
- **FR-15** — Splash and app config in `app.json` (or `app.config.ts`): app name "GymBros",
  slug `gymbro`, `userInterfaceStyle: "dark"`, splash image = the logo, splash background
  `#000000` (styleguide §8), `orientation` not locked, light status bar content.
- **FR-16** — i18n must be initialised with `i18next` and `react-i18next`, language `de` only,
  keys in a resource file; no user-visible string may be hard-coded in a component.
- **FR-17** — Dependencies of `apps/mobile` (decided 2026-12-10): the developer must install
  only (a) packages of the approved list of the stack ADR that this ticket uses, (b) the
  mandatory peer packages that `npx expo install` requires for them (A10), and (c)
  `@types/react` in the version that matches Expo SDK 58 (A10). Installing (c) is allowed and
  is not a blocker. Every other new dependency, in any `package.json` of the repository, is a
  blocker: the developer must stop and escalate instead of installing it. The developer must
  record the list of installed peer packages (name, version, the approved package that requires
  it) in the allowlist of the dependency test (AC-20) and in the hand-back; `@types/react` is
  recorded there with the requiring package "explicit approval, 2026-12-10". The
  software-architect enters that list, including `@types/react`, into the addendum of the stack
  ADR during plan or review.

### Non-functional

- **NFR-1 Accessibility (BFSG / WCAG 2.1 AA, EN 301 549 chapter 11), for this ticket.** Each item
  below is checked automatically by the criterion named in brackets:
  - 1.1.1 The logo has an accessible name "GymBros"; no meaningful element is without one (AC-11).
  - 1.3.1 / 4.1.2 The logo has the role `image`; the text is exposed as text. No element is
    marked interactive (AC-11, AC-12).
  - 1.3.4 Orientation is not locked in the app config (AC-16).
  - 1.4.3 Text contrast is at least 4.5:1 (styleguide §3: white on black 21.00) (AC-14).
  - 1.4.4 Text can scale to 200 %: `allowFontScaling` is never `false`, `maxFontSizeMultiplier`
    is unset or at least 2.0 (AC-9, AC-13), and no ancestor of the text has a fixed height
    (AC-13).
  - 1.4.10 No ancestor of the text has a fixed width or minimum width (AC-13).
  - 2.2.2 / 2.3.3 No animation exists; reduce-motion therefore needs no alternative. The screen
    source uses no `Animated`, `Reanimated` or `LayoutAnimation` (AC-13).
  - 3.1.1 Language `de` is set for the app (i18n language, AC-11; `locales` or equivalent in the
    app config, AC-16).
  - Every UI component gets an automated check by RNTL queries by role and name (architecture
    §7) (AC-11).
  - What is not covered by an automated check is listed under "Out of scope".
- **NFR-2 Security:** no secret in the repo or the bundle; only a public URL via
  `EXPO_PUBLIC_*`; no cleartext HTTP outside development (FR-7); no ATS or cleartext
  exceptions added to the native config.
- **NFR-3 Privacy (GDPR):** the app processes no personal data, makes no network request, has
  no analytics, crash reporting or logging of environment values.
- **NFR-4 Dependencies:** see FR-17 and AC-20. No library beyond the approved list, the
  mandatory peers of A10 and `@types/react` (A10) is installed.
- **NFR-5 Reproducibility:** a clean checkout needs no manual build order; `npm ci` followed by
  the commands of AC-17 and AC-18 is enough.
- **NFR-6 Traceability:** every acceptance criterion id appears in the name of at least one
  automated test, except the criteria checked by a command with exit code: AC-1, AC-2, AC-6,
  AC-8 to AC-10, AC-17 to AC-19 and the command part of AC-21 (architecture §7).
- **NFR-7 Code rules:** lint limits of `eslint/team-rules.mjs` apply to the app; named exports
  only, except files the framework requires to have a default export (routes).

## Acceptance criteria

- **AC-1** — Given the repository after this ticket, When `npm ls -w @gymbro/mobile` runs, Then
  the workspace `@gymbro/mobile` is listed, and `package-lock.json` resolves `expo` to a
  `58.x` version.
- **AC-2** — Given `apps/mobile/tsconfig.json`, When `npm run typecheck -w @gymbro/mobile`
  runs after `npm run build:shared`, Then `strict` is `true` and the command exits 0.
- **AC-3** — Given `packages/shared` exports `API_VERSION_PREFIX` with the value `"/v1"`, When the
  Jest test of the config module imports it through `@gymbro/shared` and the API URL is built,
  Then `https://api.example.com` yields `https://api.example.com/v1` and
  `https://api.example.com/` yields `https://api.example.com/v1` (no double slash).
- **AC-4** — Given `EXPO_PUBLIC_API_BASE_URL` is missing, empty, `"   "`, `"not a url"` or
  `ftp://api.example.com`, When the config is loaded with `__DEV__ = false`, Then it throws an
  `Error` whose message contains `EXPO_PUBLIC_API_BASE_URL` and does not contain the given value.
- **AC-5** — Given `EXPO_PUBLIC_API_BASE_URL=http://localhost:3000`, When the config is loaded,
  Then it throws with `__DEV__ = false` and returns `http://localhost:3000/v1` with
  `__DEV__ = true`.
- **AC-6** — Given the repository, When `git check-ignore apps/mobile/.env` runs, Then it exits
  0, and `apps/mobile/.env.example` contains `EXPO_PUBLIC_API_BASE_URL` with a comment line above
  it and no secret value.
- **AC-7** — Given the theme module, When its Jest test compares it with the table in
  styleguide §2 and §7, Then all 15 colour tokens, `space.1..8`, the radii and
  `size.touch.min` (48) match exactly, and no other colour value exists in the theme.
- **AC-8** — Given a file `apps/mobile/src/features/placeholder/x.tsx` containing the string
  `"#FFE600"` (or `rgb(0,0,0)`), When `npm run lint -w @gymbro/mobile` runs, Then it fails with
  a rule error; the same literal in `src/shared/theme/` passes.
- **AC-9** — Given a component with `allowFontScaling={false}` or
  `maxFontSizeMultiplier={1.5}`, When lint runs, Then it fails; with `maxFontSizeMultiplier={2}`
  it passes.
- **AC-10** — Given a file in `src/shared/` that imports from `@/features/...`, When lint runs,
  Then it fails with the message "shared/ must not depend on features or routes."
- **AC-11** — Given the app is rendered at route `/`, When the Jest test queries the screen, Then
  `getByRole("image", { name: "GymBros" })` and `getByText("Die App wird gerade aufgebaut.")`
  both succeed, the i18n language is `de`, and the screen contains nothing else readable.
- **AC-12** — Given the rendered screen, When the test collects all elements with an
  interactive role (`button`, `link`, `switch`, `checkbox`, `radio`, `tab`, `adjustable`) or an
  `onPress` handler, Then there are none.
- **AC-13** — Given the screen source and the rendered tree, When the test inspects it, Then no
  `Text` has `allowFontScaling={false}`, `maxFontSizeMultiplier` is undefined or at least 2,
  neither a `Text` nor any ancestor has a `height`, `maxHeight`, `width` or `minWidth` style, and
  the screen source contains no `Animated`, `Reanimated` or `LayoutAnimation`.
- **AC-14** — Given the resolved text and background colours of the screen, When the test
  computes the WCAG 2.1 contrast ratio with the relative-luminance formula, Then the ratio is at
  least 4.5, and the background equals `color.bg.default`.
- **AC-15** — Given the source file `src/app/index.tsx`, When a Jest test reads and checks it,
  Then it contains an import of the placeholder screen from `src/features/placeholder/`, a
  default export that renders it, no `StyleSheet`, no call of a function named `use…`, and no
  string literal other than import specifiers; and the text "Die App wird gerade aufgebaut."
  appears in the i18n resource file and in no `.tsx` file.
- **AC-16** — Given `app.json` / `app.config.ts`, When a Jest test reads it, Then
  `userInterfaceStyle` is `dark`, `platforms` is `["ios","android"]`, the splash image is the
  logo with background `#000000`, `orientation` is not `portrait` or `landscape` (default), name
  is "GymBros", slug is `gymbro`; and `apps/mobile/assets/` contains a logo file whose SHA-256
  equals the SHA-256 recorded in the test, taken from `git show 488676c:apps/Logo.jpeg`; and
  `apps/Logo.jpeg` does not exist.
- **AC-17** — Given a clean checkout on Node 26, When `npm ci && npm run build:shared && npm run
  lint && npm test && npm run build` runs from the repository root, Then every step exits 0 for
  all workspaces including `@gymbro/mobile`, and `@gymbro/shared` and `@gymbro/api` results are
  unchanged.
- **AC-18** — Given the clan validation container (`node:26`, `.agentic/docker/compose.yml`),
  When the `mobile` `test` and `lint` commands from `.agentic/workflow.yaml` run, Then both exit
  0, and the `api` and `shared` commands still exit 0.
- **AC-19** — Given `npm run build -w @gymbro/mobile`, When it runs (after `build:shared`),
  Then JavaScript bundles for `ios` and `android` are written to a directory that is ignored by
  git and the command exits 0.
- **AC-20** — Given a Jest test with an allowlist, When it reads `apps/mobile/package.json`
  (`dependencies` and `devDependencies`), Then every package name is either an approved package
  of the stack ADR that this ticket uses or an entry of the recorded peer list (FR-17) with the
  installed version; the allowlist names `@types/react` with its installed version (explicitly
  allowed, A10) and no other package outside these two sources; and `packages/shared/package.json` and the root `package.json` contain no
  dependency name that was not in them at commit `488676c`; and `npx expo install --check` run
  in `apps/mobile` exits 0.
- **AC-21** — Given the repository after this ticket, When a Jest test (or a shell check)
  reads `docs/onboarding.md` and `apps/mobile/README.md`, Then `docs/onboarding.md` §2 contains
  the commands `cp apps/mobile/.env.example apps/mobile/.env` and `npx expo start`; the README
  contains `EXPO_PUBLIC_API_BASE_URL`, "Node 26", and the script names `lint`, `typecheck`,
  `test` and `build`; and, with `apps/mobile/.env` copied from `.env.example`,
  `npx expo config --json` run in `apps/mobile` exits 0.

## Edge cases

| Case | Expected behaviour |
|---|---|
| Config variable missing, empty, whitespace, malformed, wrong scheme | Throws at start, named variable, no value in message (AC-4) |
| Base URL with trailing slash or `/` only path | No double slash (AC-3) |
| `http` URL in a production build | Rejected (AC-5); accepted only when `__DEV__` |
| `@gymbro/shared` not built | Type check and tests fail with a module-not-found error naming the package; validation commands build it first (FR-12, NFR-5). Not silently skipped |
| App without network | Screen unchanged; the app makes no network request (NFR-3) |
| App backgrounded, killed, reopened | Screen identical; no state is stored |
| 200 % font size, 320 dp width, landscape | Checked only through the proxies of AC-13 and AC-16 (no fixed height / width, no font-scaling limit, orientation not locked); rendering itself is not checked (see Out of scope) |
| Screen reader | Logo found by role `image` and name "GymBros", text found as text (AC-11); the spoken output is not checked (see Out of scope) |
| Reduce motion | No animation exists (AC-13) |
| Light OS theme | App stays dark (`userInterfaceStyle: dark`, AC-16); known limitation per styleguide §4 |
| Unapproved dependency needed | Developer stops and escalates (FR-17); jest version conflict with `jest-expo` is reported as a blocker, not resolved by a silent downgrade |
| Double submit, concurrent edit, permissions, paging | Not applicable, no input or data |

## API contract

No HTTP API is called. The only contract element is the constant `API_VERSION_PREFIX = "/v1"`
in `@gymbro/shared`, matching the API's `/v1` prefix (`apps/api/src/configure-app.ts`).

## Technical notes

- Existing conventions: root workspaces `apps/*`, `packages/*`; `@gymbro/shared` is ESM and
  built with `tsc` into `dist/`; the clan validation commands start with `npm ci` and
  `npm run build:shared`. Root `build` runs `--workspaces`, in which `apps/*` precede
  `packages/*`; the app build must still work from a clean checkout (NFR-5).
- Jest for the app uses the `jest-expo` preset and `@testing-library/react-native`; root
  `jest` is 30.x and must stay compatible with the preset. A version conflict is reported by
  the developer as a blocker, not resolved by a silent downgrade (decided 2026-12-10).
- ESLint stack of the repo: `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`
  (team setup); no `eslint-config-expo`.
- Status bar: use React Native's own `StatusBar` (no extra package).
- Logo moved from `apps/Logo.jpeg`; `docs/styleguide.md` §0 and §8 still name the old path and
  must be updated by their owner (follow-up for the ux-designer, not in this ticket's file
  scope).

## Open questions

1. **Logo path in `docs/styleguide.md`** §0 and §8: adjustment is a follow-up task for the
   ux-designer; not part of this ticket.

## Out of scope

- Any feature: login, account, navigation beyond one screen, tab bar, tabs, modals.
- API calls, `@tanstack/react-query`, `expo-secure-store`, sockets, push, image picker.
- Reusable UI components (atoms, buttons, inputs) and the component inventory of the styleguide.
- App icon, adaptive icon, store assets, EAS, store builds, development build, deployment.
- Maestro flows, `docs/accessibility.md`, light theme, web platform.
- Installing `expo-dev-client`, `react-native-gesture-handler`, `react-native-reanimated`.
- Fixing `npm audit` findings, TypeScript or Prisma upgrades, GB-001 topics.
- Internationalised host names (IDNA / Punycode): rejected by FR-7, never accepted or validated.
- Any manual test. Not checked automatically in this ticket, therefore not verified:
  spoken output and reading order of VoiceOver and TalkBack; rendering at 200 % system font
  size, at 320 dp width and in landscape; contrast measured on a real device (only the token
  values are computed, AC-14); the platform scanners (Xcode Accessibility Inspector, Android
  Accessibility Scanner); visual appearance on a simulator or emulator, including the status bar
  content colour and the splash screen; that the Expo dev server starts and the app opens in
  Expo Go (only the configuration is checked, AC-21).

## Changelog

- 2026-12-11: FR-7 narrowed to a strict host subset (Kübra)
- 2026-12-11: FR-7.3 port range 1–65535 (Kübra)
- 2026-12-11: FR-7.2 single trailing dot allowed
