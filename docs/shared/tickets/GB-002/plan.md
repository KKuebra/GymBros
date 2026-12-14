# Plan: GB-002

> Written by the software-architect in the plan phase, next to `tasks.md`.
> Spec: [spec.md](spec.md) (approved). Area: frontend. Touched services: `mobile`, `shared`.

## Approach

Create `apps/mobile` as the npm workspace `@gymbro/mobile` with Expo SDK 58 and Expo Router,
following `docs/architecture.md` §3 exactly. No new layer and no new pattern: the app follows
the existing layout, the shared ESLint team rules and the clan validation that already exists
for `mobile` (A2).

Runtime structure (one screen, no data fetching):

```
src/app/_layout.tsx          RootLayout → <AppProviders><Slot /></AppProviders>
src/app/index.tsx            default export → <PlaceholderScreen />   (import + render only, FR-3)
src/providers/AppProviders.tsx
                             - import "@/shared/i18n" (side effect: init i18next, lng "de")
                             - readApiConfig() once at module scope → fails fast at start (FR-7)
                             - <SafeAreaProvider>, <StatusBar barStyle="light-content" />
src/features/placeholder/    screens/PlaceholderScreen.tsx, index.ts, __tests__/
src/shared/config/           api-config.ts (only reader of process.env), index.ts
src/shared/i18n/             index.ts (init), locales/de.json
src/shared/theme/            colors.ts, metrics.ts (space, radius, size), index.ts
```

- **`Slot`, not `Stack`:** a `Stack` adds a native header with the route name; that would be a
  second readable element and break AC-11. `Slot` renders the route only.
- **Config (FR-5..FR-7):** `buildApiUrl(rawBaseUrl: string | undefined, isDev: boolean): string`
  is pure (trim, `new URL`, scheme check, strip trailing slashes, append `API_VERSION_PREFIX`).
  `readApiConfig(): ApiConfig` is the only function reading
  `process.env.EXPO_PUBLIC_API_BASE_URL` (dot notation, no destructuring: Expo inlines
  `EXPO_PUBLIC_*` only in that form) and passes `__DEV__`. The thrown message is a constant,
  e.g. `"EXPO_PUBLIC_API_BASE_URL must be an https URL (http only in development)."`; it never
  interpolates the value. Tests target `buildApiUrl` with `isDev` injected (AC-3..AC-5) and one
  test covers `readApiConfig` with the env set by Jest.
- **Fail fast at start:** `AppProviders` calls `readApiConfig()` once at module scope. This puts
  the config module and the `@gymbro/shared` import into the bundle (FR-4) and implements the
  edge case "throws at start". B-01 will pass the result into the `shared/api` client.
- **Theme (FR-9):** nested objects for ergonomic use: `color.bg.default`, `color.text.primary`,
  `color.accent.default`, `color.accent.pressed`, …; `space[1..8]`, `radius.{s,m,l,pill}`,
  `size.touch.min = 48`. Rule for the styleguide name → object path: split at `.`, walk the
  object, if the result is an object take `.default` (so `color.accent` → `color.accent.default`).
  The theme test parses the §2 table of `docs/styleguide.md` (`| \`color.x\` | \`#hex\` |` rows)
  and compares every row through that rule, then asserts the theme has no extra colour leaf.
  This keeps the styleguide the contract (styleguide intro: "this file is the contract").
- **Screen (FR-11):** `SafeAreaView` (safe-area-context) with `flex: 1`,
  `backgroundColor: color.bg.default` → `ScrollView` with
  `contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", padding: space[4] }}`
  → RN `Image` (`accessible`, `accessibilityRole="image"`,
  `accessibilityLabel={t("common.appName")}`, `width: "100%"`, `aspectRatio: 3 / 2`,
  `resizeMode="contain"`) and RN `Text` (`color.text.primary`, 16, `t("placeholder.status")`).
  The `ScrollView` keeps the text reachable at 200 % font and in landscape without any fixed
  height or width on a text ancestor (AC-13). `width` sits on the image only, which is not an
  ancestor of the text.
- **i18n (FR-16):** `i18next.use(initReactI18next).init({ lng: "de", fallbackLng: "de",
  resources: { de: { translation: de } }, interpolation: { escapeValue: false } })`, synchronous
  init (option name per installed i18next major: `initAsync: false` in current versions; check
  the installed version). Keys: `common.appName = "GymBros"`, `placeholder.status = "Die App
  wird gerade aufgebaut."`. The logo label is in i18n as well, so no `.tsx` holds a shown or
  spoken string.
- **Path aliases:** `@/*` → `src/*` (already assumed by `eslint/team-rules.mjs` `appBoundaries`)
  and `@assets/*` → `assets/*`. The alias for assets is needed because a relative import from a
  feature (`../../../../assets/…`) matches the feature boundary pattern `../../*/**` and fails
  lint. Both aliases: `tsconfig.json` `paths` (Metro reads them) and `jest.config.js`
  `moduleNameMapper`.
- **`@gymbro/shared` (FR-4, A1, A3):** add `export const API_VERSION_PREFIX = "/v1";` to
  `packages/shared/src/index.ts`. The app resolves it through the package `exports` (`dist/`):
  TypeScript via `moduleResolution: "bundler"` (Expo base), Metro via package exports (default in
  current SDKs), Jest via the workspace symlink (realpath outside `node_modules`, so babel
  transforms the ESM output).
- **TypeScript:** `apps/mobile/tsconfig.json` extends `expo/tsconfig.base` (not the root
  `tsconfig.base.json`, whose `nodenext` resolution does not fit a Metro bundle), sets
  `strict: true`, `paths`, and includes `src`, `test` and a committed `src/expo-types.d.ts` with
  `/// <reference types="expo/types" />` (image module declarations, `process.env` types).
  The generated `expo-env.d.ts` is gitignored and not relied on, so `tsc` works on a clean
  checkout (NFR-5).
- **ESLint (FR-10):** `apps/mobile/eslint.config.mjs`, same shape as `apps/api` and
  `packages/shared`: `js.configs.recommended`, `tseslint.configs.recommendedTypeChecked` with
  `projectService`, `cleanCodeRules`, `...appBoundaries`, `testOverrides`, plus
  `eslint-plugin-react-hooks` (`rules-of-hooks`, `exhaustive-deps` as errors) and
  `no-restricted-syntax` selectors:
  - colour literals: `Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]`,
    `Literal[value=/^\\s*(rgba?|hsla?)\\(/i]` and the same for `TemplateElement`;
  - `JSXAttribute[name.name="allowFontScaling"][value.expression.value=false]`;
  - `JSXAttribute[name.name="maxFontSizeMultiplier"] > JSXExpressionContainer > Literal[value<2]`.

  ESLint does not merge one rule's options across config objects (see the comment in
  `team-rules.mjs`): object for `src/**` = colour + font selectors; object for
  `src/shared/theme/**` (later, wins) = font selectors only. The rule definitions stay in the
  app config because the app is their only consumer; `team-rules.mjs` keeps its exports
  unchanged (only its "Not used yet" comment on `appBoundaries` is updated).
- **Validation (FR-12):** the `mobile` entries in `.agentic/workflow.yaml` and
  `.agentic/docker/compose.yml` already match FR-12; no change planned. Touch them only if the
  container run fails.

## Reused

- `eslint/team-rules.mjs`: `cleanCodeRules`, `testOverrides`, `appBoundaries` (message for
  AC-10 already defined there).
- ESLint config shape of `apps/api/eslint.config.mjs` and `packages/shared/eslint.config.mjs`.
- Root scripts `build`, `build:shared`, `lint`, `typecheck`, `test` (`--workspaces
  --if-present`); root devDependencies `eslint`, `@eslint/js`, `typescript-eslint`,
  `typescript`, `jest`, `@types/jest`, `@types/node`, `prettier`.
- Root `.gitignore` already ignores `.env`, `.env.*` (except `.env.example`) and `dist/`, so AC-6
  and the `expo export` output (AC-19) are covered.
- `.agentic` `mobile` service and commands (A2).
- `docs/styleguide.md` §2, §7 as the token source; `docs/architecture.md` §3, §6, §7.

## Changes

`packages/shared`
- `packages/shared/src/index.ts` — add `API_VERSION_PREFIX = "/v1"` (A1). Nothing else.

`apps/mobile` (new workspace)
- `package.json` — name `@gymbro/mobile`, `private`, `"main": "expo-router/entry"`, scripts
  `start` (`expo start`), `lint` (`eslint . && tsc --noEmit`), `typecheck` (`tsc --noEmit`),
  `test` (`jest`), `build` (`expo export --platform ios --platform android`, output `dist/`,
  ignored). Dependencies only via `npx expo install` (FR-17).
- `app.json` — `expo.name` "GymBros", `slug` "gymbro", `scheme` "gymbro" (Expo Router linking),
  `platforms` `["ios","android"]`, `orientation` `"default"`, `userInterfaceStyle` `"dark"`,
  `splash` `{ image: "./assets/logo.jpeg", resizeMode: "contain", backgroundColor: "#000000" }`,
  `ios.infoPlist.CFBundleDevelopmentRegion` `"de"` (3.1.1, NFR-1), `plugins` `["expo-router"]`.
  No icon (A8), no ATS or cleartext exceptions (NFR-2). `app.json` (static) instead of
  `app.config.ts` so tests read it with `JSON.parse`.
- `assets/logo.jpeg` — `git mv apps/Logo.jpeg apps/mobile/assets/logo.jpeg` (kebab-case name,
  identical bytes; FR-11).
- `tsconfig.json`, `src/expo-types.d.ts` — see Approach.
- `jest.config.js` — `preset: "jest-expo"`, `roots: ["<rootDir>/src", "<rootDir>/test"]`,
  `moduleNameMapper` for `@/` and `@assets/`, and before the export
  `process.env.EXPO_PUBLIC_API_BASE_URL ??= "https://api.example.com"` (set in the Jest parent
  process, so it works whether babel inlines the value at transform time or it is read at run
  time).
- `eslint.config.mjs` — see Approach. Global ignores: `dist/`, `node_modules/`, `coverage/`,
  `.expo/`, `expo-env.d.ts`, `*.config.js`.
- `.env.example` — comment line + `EXPO_PUBLIC_API_BASE_URL=http://localhost:3000` (dev only,
  public value).
- `README.md` — FR-14 content.
- `src/app/_layout.tsx`, `src/app/index.tsx` — see Approach.
- `src/providers/AppProviders.tsx`.
- `src/features/placeholder/index.ts`, `screens/PlaceholderScreen.tsx`, `__tests__/`.
- `src/shared/config/{api-config.ts,index.ts,__tests__/}`.
- `src/shared/i18n/{index.ts,locales/de.json,__tests__/}`.
- `src/shared/theme/{colors.ts,metrics.ts,index.ts,__tests__/}`.
- `.gitkeep` in `src/shared/{ui,api,lib}/` (FR-3).
- `test/` — repository-level tests that read files or run tools (not UI): `contrast.ts`
  (WCAG relative-luminance helper, test-only), `contrast.test.ts`, `app-config.test.ts`,
  `route-source.test.ts`, `lint-rules.test.ts`, `dependencies.test.ts`, `docs.test.ts`.

Repository
- `.gitignore` — add `.expo/` and `expo-env.d.ts`.
- `package-lock.json` — regenerated by `npx expo install` / `npm install`.
- `docs/onboarding.md` §2 — `cp apps/mobile/.env.example apps/mobile/.env`, `npx expo start`
  (from `apps/mobile`, or `npm run start -w @gymbro/mobile`).
- `eslint/team-rules.mjs` — comment only ("Not used yet" → used by `apps/mobile`).
- `docs/architecture.md` §3 — updated in this plan (assets, test folder, temporary
  `placeholder` slug, aliases).
- Not changed: `apps/api`, `.agentic/*` (unless the container run fails, FR-12),
  `docs/styleguide.md` (follow-up for the ux-designer, spec open question 1).

## Test strategy

Feature ticket: every task ships with its tests; every AC id appears in a test name except the
command-only criteria (NFR-6). All Jest tests run in `npm test -w @gymbro/mobile` and in the
clan `mobile test` command.

| AC | Level | Where |
|---|---|---|
| AC-1, AC-2, AC-17, AC-18, AC-19 | command, exit code | developer runs and records in the hand-back; tester repeats |
| AC-3, AC-4, AC-5 | unit | `src/shared/config/__tests__/api-config.test.ts` (`buildApiUrl` with injected `isDev`; one `readApiConfig` test) |
| AC-6 | command + unit | `git check-ignore apps/mobile/.env`; `.env.example` content checked in `test/docs.test.ts` |
| AC-7 | unit | `src/shared/theme/__tests__/theme.test.ts` (parses styleguide §2 / §7) |
| AC-8, AC-9, AC-10 | tool test | `test/lint-rules.test.ts`: spawns `npx eslint --stdin --stdin-filename <path>` with snippets for `src/features/placeholder/x.tsx`, `src/shared/theme/x.ts`, `src/shared/lib/x.ts`; asserts exit code and message |
| AC-11, AC-12, AC-13, AC-14 | component (RNTL) | `src/features/placeholder/__tests__/PlaceholderScreen.test.tsx`; render through `renderRouter` from `expo-router/testing-library` with the real `src/app` (includes `_layout`); queries by role and name only |
| AC-15 | tool test | `test/route-source.test.ts` (TypeScript compiler API on `src/app/index.tsx`; recursive scan of `.tsx` files for the status text) |
| AC-16 | tool test | `test/app-config.test.ts` (reads `app.json`; SHA-256 of `assets/logo.jpeg` via `node:crypto` against a constant; `apps/Logo.jpeg` absent) |
| AC-20 | tool test + command | `test/dependencies.test.ts` (allowlist; root and shared names compared to a constant copied from commit `488676c`); `npx expo install --check` as command |
| AC-21 | tool test + command | `test/docs.test.ts`; `npx expo config --json` as command |

Notes:
- Tests in `test/` must not call `git`: in the clan container the worktree's `.git` file points
  outside the mount. Hence constants: the logo SHA-256 (developer computes it once with
  `git show 488676c:apps/Logo.jpeg | shasum -a 256` and writes it into the test with that
  command in a comment) and the root dependency names at `488676c`: `@eslint/js`,
  `@types/jest`, `@types/node`, `eslint`, `jest`, `prettier`, `ts-jest`, `typescript`,
  `typescript-eslint`; `packages/shared` had none.
- AC-13 tree check: walk `parent` from the text element to the root, `StyleSheet.flatten` each
  `style`, assert none has `height`, `maxHeight`, `width`, `minWidth`. Source check: regex over
  `src/features/placeholder/**` for `Animated|Reanimated|LayoutAnimation`.
- AC-12: `screen.UNSAFE_root.findAll(n => interactiveRoles.includes(n.props.accessibilityRole ?? n.props.role) || typeof n.props.onPress === "function")` is empty. (`UNSAFE_root` is acceptable here because the criterion is about the whole tree, not a user query.)
- AC-14: `contrast(color.text.primary, color.bg.default) >= 4.5` with the resolved text and
  screen background taken from the rendered tree (flattened styles), plus background ===
  `color.bg.default`. `test/contrast.test.ts` proves the helper (white/black = 21, yellow on
  black ≈ 16.57 from styleguide §3).

## Decisions

- No ADR. The choices above are local to the app scaffold and documented here, in
  `apps/mobile/README.md` and in `docs/architecture.md` §3.
- Stack ADR addendum (FR-17): the peer list with versions is only known after installation. The
  software-architect adds it to `docs/shared/decisions/2026-12-09-tech-stack.md` (addendum) in
  the **review** phase from the developer's hand-back, including `@types/react` and
  `eslint-plugin-react-hooks` (see risks).

## Risks / open questions

- **Styleguide has 16 colour tokens, spec says 15** (FR-9, AC-7). The §2 table lists 16 rows
  (incl. `status.warning`). Decision: implement every row of the table; the test derives the
  count from the table. The number 15 in the spec is a counting error; the wording "every
  semantic colour token of styleguide §2" wins.
- **`eslint-plugin-react-hooks` is not installed yet** (root lockfile has none). FR-10(d) needs
  it; the stack ADR lists "ESLint (+ typescript-eslint, react-hooks)" as approved team setup.
  Decision: install it as a devDependency of `apps/mobile` (not root, AC-20 forbids new root
  names) and list it in the AC-20 allowlist as "approved team setup, stack ADR". If its peer
  range does not accept ESLint 10, stop and escalate (no downgrade).
- **Jest 30 vs. `jest-expo` (SDK 58)**: if `jest-expo` requires another Jest major, report a
  blocker (spec technical notes); no silent downgrade.
- **Splash config in SDK 58:** plan uses the top-level `splash` key. If SDK 58 accepts splash
  config only through the `expo-splash-screen` config plugin and that package is not a mandatory
  peer installed by `npx expo install` for the approved packages, it is an unapproved package →
  escalate (FR-17). Check against docs.expo.dev for SDK 58 and record the finding in
  `docs/shared/knowledge/`.
- **`EXPO_PUBLIC_*` in Jest:** whether `babel-preset-expo` inlines at transform time in the test
  environment was not verified (no web access in this phase). The plan is robust to both (value
  set in `jest.config.js` before transform; pure `buildApiUrl` for the matrix). Developer records
  the observed behaviour in `docs/shared/knowledge/`.
- **Typed linting of `--stdin` snippets** (AC-8..AC-10): `projectService` may reject a
  non-existent file path. Fallback: the lint test passes `--parser-options` / an override config
  that disables type information for the snippet (the tested rules are syntax-only), still using
  the app config for everything else. Must not change the real lint config.
- **`renderRouter`** needs `expo-router/testing-library` (ships with `expo-router`, no extra
  package). If it is not usable with SDK 58 + RNTL, render `<AppProviders><Index /></AppProviders>`
  directly; AC-11 wording ("rendered at route `/`") is then met by rendering the route module.
- **`npm ci` on Linux with a lockfile from macOS:** Metro / lightningcss use platform-specific
  optional packages. If `npm ci` in the container misses them, regenerate the lockfile with
  `npm install` (no new package names) and note it.
- **`npx expo install --check` may need network** (Expo API). It is a command check in the
  hand-back, not part of Jest, so the clan test run stays offline-safe.
- **Startup fail-fast without `.env`:** the app throws at start if a developer forgets the
  `.env`. Intended (edge cases table); README and onboarding name the copy step first.
- **Android language declaration (3.1.1):** iOS gets `CFBundleDevelopmentRegion: "de"`; Android
  has no app-config equivalent without native resources. The i18n language `de` is the
  automated proxy; reading language on Android goes to the pre-release audit.
- **`expo-router` peers** (`expo-linking`, `expo-constants`, `react-native-screens`, possibly
  `expo-status-bar`): allowed under A10 as long as `npx expo install` requires them; optional
  web peers (`react-dom`, `react-native-web`) are not installed (web not configured).
- **API does not use `API_VERSION_PREFIX` yet** (`apps/api/src/configure-app.ts` hard-codes
  `v1`). Out of scope (`api` not touched); follow-up chore to make the API import the constant.
- **Follow-up for the ux-designer:** logo path in `docs/styleguide.md` §0 and §8 →
  `apps/mobile/assets/logo.jpeg`.
