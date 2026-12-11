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

## React Native `URL` does not validate

`new URL("not a url")` does not throw in React Native (its `URL` is a thin string wrapper). URL
validation in `src/shared/config/api-config.ts` uses an explicit pattern instead. The pattern
requires a host that starts with a letter or digit (or a bracketed IPv6 address), allows only
`[a-z0-9._-]` in host names, no empty label (`https://a..b`; one trailing dot is allowed) and a
numeric port 1–65535 (spec FR-7.3; port 0 is rejected); so values the WHATWG parser rejects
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
missing (intended fail-fast). The top-level `splash` key in `app.json` was accepted by the export;
`npx expo config --json` was not run in the implement phase (not in the allowed commands).
