# Expo app setup (SDK 58) — findings from GB-002

Checked against the installed packages (Expo 58.1.2, React Native 0.88.2, expo-router 58.0.35,
jest-expo 58.0.16, @testing-library/react-native 14.1.1, TypeScript 6.0, ESLint 10) on
2026-12-11. Read this before changing `apps/mobile` tooling.

## TypeScript 6

- `types` defaults to `[]`: no `@types/*` package is loaded automatically. `apps/mobile/tsconfig.json`
  lists `"types": ["node", "jest"]` (same as `apps/api`). Without it every test fails type checks
  and typed lint reports hundreds of `no-unsafe-*` errors.
- `expo/tsconfig.base` (moduleResolution `bundler`, `customConditions: ["react-native"]`) is the
  base, not the repo `tsconfig.base.json`.
- `expo/types` declares no image modules; `src/expo-types.d.ts` declares `*.jpeg`.

## Jest (jest-expo)

- jest-expo 58 accepts Jest 30 (`peerDependencies.jest: ^29 || ^30`); its peers
  `@react-native/jest-preset` and RNTL's `test-renderer` are installed by npm as peers (lockfile
  `peer: true`), not listed in `package.json`.
- No `babel.config.js` is needed: jest-expo falls back to `babel-preset-expo`.
- `@gymbro/shared` (ESM `dist/`) works in Jest through the workspace symlink: the realpath is
  outside `node_modules`, so babel transforms it. It must be built first (`npm run build:shared`).
- `EXPO_PUBLIC_API_BASE_URL` is set in `jest.config.js` before the preset runs, so the value is
  there whether or not babel inlines it. Whether babel-preset-expo inlines `EXPO_PUBLIC_*` under
  Jest was not determined.

## React Native Testing Library 14 and expo-router

- `render` and `renderRouter` are **async** (`await renderRouter(...)`).
- No `UNSAFE_root`; use `screen.container.queryAll(predicate)` (host elements of `test-renderer`;
  `node.parent`, `node.props`, `node.children`).
- `renderRouter(absolutePathToSrcApp, { initialUrl: "/" })` renders the real routes. Pass an
  absolute path: a relative one is resolved against `process.cwd()` and required from inside
  expo-router.
- Expo Router's root already wraps the app in a `SafeAreaProvider` (with zero insets in tests), so
  `src/providers/AppProviders.tsx` does not add one.

### Component test helpers and mocks (GB-041)

- **Ionicons:** the real icon set may render an empty `Text` while its font is not loaded. To assert
  icon name or colour, mock it with `@test/ionicons-mock` (usage in the file header); icons then have
  the testID `icon-<name>`. `styleOf` from `@test/style-of` returns the flattened style of an element.
- **Platform:** `jest.replaceProperty(Platform, "OS", "android")`, and restore it after each test.
- **TextInput focus:** spy on `TextInput.prototype.focus`; React Native's Jest setup mocks the
  instance methods on the prototype.
- **Fake timers:** advance them inside an awaited `act`. Call `jest.restoreAllMocks()` before
  `jest.useRealTimers()`, because spies on `setTimeout` captured the fake functions. With
  `renderRouter`, switch to fake timers only after the first screen has appeared.
- **Slow first render:** the first render in a file can exceed Jest's 5 s limit in the parallel Docker
  run although it passes locally (`SwipeTutorial.test.tsx` has a 15 s timeout for this). If more tests
  are affected, set `testTimeout` once in the mobile Jest config.

### Screen tests with a mocked API (GB-042)

Helpers in `apps/mobile/test/` (import as `@test/...`):

| Helper | Use |
|---|---|
| `render-with-providers` | `renderWithProviders(<Screen />)` adds query client, safe area and toast, and returns the query client |
| `api-answers` | `answerApi({ "GET /me/likes": ... })` for a mocked `apiRequest`; an `Error` as answer rejects, and so does a request without an answer |
| `alert-dialog` | `recordDialogs()` and `pressDialogButton(dialog, label)` for native `Alert` dialogs |
| `source-files` | `sourceFiles(folder)` lists `.ts`/`.tsx` files for source scans |

- **"Is not shown" checks:** call `await settleQueries(queryClient)` first, otherwise the check can pass
  only because the data has not arrived yet. React Query informs its observers in the next timer tick,
  so waiting for `isFetching() === 0` alone is not enough.
- **Swipe gesture:** spy on `PanResponder.create`, keep the config and call its `onPanResponderRelease`
  with `{ dx }` inside `act` (`features/swipe/__tests__/DeckSwipe.test.tsx`).
- **Tests for route files** belong in `apps/mobile/test/` (`tabs.test.tsx`): a test file under `src/app/`
  would become a route.
- **Source scans** also read the test files. Build a forbidden word from parts (`test/app-name.test.ts`).

## React Native `URL` does not validate

`new URL("not a url")` does not throw in React Native (its `URL` is a thin string wrapper). URL
validation in `src/shared/config/api-config.ts` uses an explicit pattern instead. The pattern
requires a host that starts with a letter or digit (or a bracketed IPv6 address), allows only
`[a-z0-9.-]` in host names (no `_`), no empty label (`https://a..b`; one trailing dot is allowed)
and a numeric port 1–65535 (spec FR-7.3; port 0 is rejected). Labels starting with `xn--`
(punycode, not validated) and IPv4 parts with leading zeros (WHATWG reads them as octal) are
rejected too. So values the WHATWG parser rejects
(`https://:3000`, `https://host:abc`, `https://host:99999`, `https://exa<mple.com`) fail at
start, not at the first request.

The host is then checked like the WHATWG parser does: a host whose last label is numeric must be
a dotted IPv4 address with exactly four parts of 0–255 (`https://256.1.1.1`, `https://1.2.3.4.5`
and `https://api.example.123` fail); a bracketed host must be a valid IPv6 address (eight groups,
or fewer with exactly one `::`, optional IPv4 tail). Stricter than WHATWG on purpose: shortened
or hex IPv4 forms (`https://1.2.3`, `https://0x7f.0.0.1`) are rejected. Tests must not use Node's
`URL` as an oracle for this test data: its verdict differs between Node versions (Node 26 in the
clan Docker run vs. Node 25 locally), so the rejection cases assert only our own rules.

## ESLint

- Typed linting (`projectService`) rejects `--stdin` snippets for files that are not on disk
  ("was not found by the project service"). `test/lint-rules.test.ts` therefore uses
  `test/eslint-snippet.config.mjs`: the app config plus `tseslint.configs.disableTypeChecked`.
- Use `--format json` when asserting messages: the stylish formatter drops the trailing period.
- `eslint-plugin-react-hooks` 7 supports ESLint 10 (peer range up to `^10.0.0`).

## Build

`expo export --platform ios --platform android` writes Hermes bundles and assets into `dist/`
(gitignored) and needs no `.env`; the bundle then throws at start because the API URL is
missing (intended fail-fast). The top-level `splash` key in `app.json` is accepted by both the
export and `npx expo config --json` (exit 0 on Node 26, GB-002 `evidence.md`).

For the `expo config` evidence run, `.env` was copied from `.env.example` first and deleted
afterwards; whether it also passes without `.env` was not tested.
`npx expo install --check` needs no `.env` and reports "Dependencies are up to date" for SDK 58.

## EAS build setup (T9, 2026-12-15)

Checked against [eas.json](https://docs.expo.dev/eas/json/) and the installed SDK 58 config types.

- **Config split:** `apps/mobile/app.json` stays static (tests read it as JSON).
  `apps/mobile/app.config.ts` receives it as `config` and adds `ios.bundleIdentifier` and
  `android.package` from one constant `APP_IDENTIFIER`. It is listed in `tsconfig.json`
  `include`, otherwise typed ESLint fails with "not found by the project service".
- **Identifiers (decided 2026-12-23):** `APP_IDENTIFIER` in `app.config.ts` is
  `de.korkmazapps.gymbro` (permanent after the first upload; Kübra can veto before it) and
  `build.production.env.EXPO_PUBLIC_API_BASE_URL` in `eas.json` is `https://api.gymbro.korkmaz-apps.de`.
  Display name is "GymBro" (`app.json`, pinned in `test/app-config*.test.ts`); i18n and permission texts
  use the same name since GB-042 (`test/app-name.test.ts`).
- **API URL per profile:** `preview` extends `production`, so it inherits the https URL
  (release JS has `__DEV__ = false`, which rejects http). `development` sets none: a dev-client
  build loads its JS from Metro, which reads the local `.env` (LAN http URL, `__DEV__ = true`).
  `.env` is gitignored and is not part of an EAS build.
- **Versions:** `cli.appVersionSource: remote` with `autoIncrement: true` bumps iOS build number
  and Android `versionCode` on EAS servers; `version` (0.1.0) is user-facing and bumped by hand.
- **Export compliance:** `ios.config.usesNonExemptEncryption: false` becomes
  `ITSAppUsesNonExemptEncryption=false` in Info.plist (seen with `expo config --type introspect`).
  `--type public` hides the `config` key by design.
- **Icons:** `assets/icon.png` (1024 px, opaque, no alpha) and `assets/adaptive-icon.png`
  (transparent, on black `backgroundColor`) are cropped from `assets/logo.jpeg`, not new artwork.
  The splash still uses `logo.jpeg` (pinned by `test/app-config.test.ts`). The images still show
  "GYMBROS" (as of GB-042); new files from Kübra are needed before the store screenshots.
- **Shared package in the cloud build (2026-12-24):** `packages/shared` exports only `dist/`
  (gitignored), so the EAS builder has no `@gymbro/shared` and Metro fails with "Unable to resolve
  `@gymbro/shared`". `apps/mobile/package.json` therefore has the
  [npm hook](https://docs.expo.dev/build-reference/npm-hooks/) `eas-build-post-install`
  (`npm run build:shared --prefix ../..`), which runs after install/prebuild/pods and before
  "Bundle JavaScript". The Expo docs do not state the hook's working directory; it is read from
  the app's `package.json`, so the script goes to the repo root with `--prefix ../..`.
  (The monorepo guide suggests `postinstall` instead; the EAS-only hook avoids rebuilding on every local install.)
- **Not done:** `expo-dev-client` is not installed, so the `development` profile cannot yet build
  a dev client (needs approval). `eas init` (writes `owner`, `extra.eas.projectId`) and
  `submit.production` details are left to Kübra.
- **RECORD_AUDIO:** `expo-image-picker` option `microphonePermission: false` turns the permission into a
  manifest `tools:node="remove"` entry (checked with `npx expo config --type introspect`; `--json` no longer lists it).

## Routing gaps to know

- There is no `src/app/+not-found.tsx`. An unknown deep link (scheme `gymbro`) shows Expo Router's
  built-in **English** "Unmatched Route" screen with interactive elements, which breaks the
  German-only UI and WCAG 3.1.1. The first ticket with navigation adds a German not-found route
  from i18n keys, with an RNTL a11y test.
- `apiConfig` is exported from `src/providers/AppProviders.tsx` (module-load fail-fast). Do not
  import it from `src/shared/`: that points `shared → providers`, against architecture §3. Move
  `export const apiConfig = readApiConfig()` into `src/shared/config/index.ts` when the API
  client (B-01) needs it.

## Test hygiene for `process.env`

Restoring with `process.env.X = original` when `original` is `undefined` stores the string
`"undefined"` and leaks into later tests in the same worker. Delete the key instead:
`if (original === undefined) delete process.env.X; else process.env.X = original;`.

## File uploads: the global `fetch` is expo/fetch

- In SDK 58, `expo/src/winter/runtime.native.ts` replaces the global `fetch` with expo/fetch
  (opt-out `EXPO_PUBLIC_USE_RN_FETCH=1`, not used here). It serialises `FormData` itself in
  `convertFormDataAsync` and accepts only strings and Blobs.
- React Native's `{ uri, name, type }` file object makes `fetch()` throw
  `Unsupported FormDataPart implementation` before any request leaves the device.
- Upload a local file as a Blob: `(await fetch(fileUri)).blob()`, then
  `form.append("photo", blob, "photo.jpg")` (see `features/profile/api/profile.api.ts`).
- jest-expo stubs Expo's FormData patch; tests that need the real behaviour use
  `jest.requireActual("expo/src/winter/FormData")` on React Native's FormData.
- `manipulateAsync` from expo-image-manipulator is deprecated (wrapper around
  `ImageManipulator.manipulate(...).renderAsync()`), still works in SDK 58.

## Sources

- GB-002: `review.md` (notes), `test-report.md` (observations), `evidence.md`
- Installed package metadata in `node_modules` (versions above)
- GB-041: component tests in `apps/mobile/src/shared/ui/__tests__/`, `review.md`
- GB-042: helpers in `apps/mobile/test/`, `plan.md`, `test-report.md`

_Last confirmed: 2026-12-14 in GB-002; component and screen test helpers 2027-01-01 in GB-042_
