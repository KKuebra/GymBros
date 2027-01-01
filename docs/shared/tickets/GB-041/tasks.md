# Tasks: GB-041

Ordered, each independently testable. Feature ticket: every task ships with its tests. Paths under
`apps/mobile/src/`. Test names contain the AC id. Run `npm run lint -w @gymbro/mobile` and
`npm test -w @gymbro/mobile` after each task.

## T1 — Code point helpers
- **Files**: `shared/lib/code-points.ts`, `shared/lib/index.ts`
- **Tests**: `shared/lib/__tests__/code-points.test.ts` — count of emoji = 1, truncate 500 → 300 without splitting an emoji (supports AC-25, AC-26)
- **Depends on**: none

## T2 — IconButton and StatusPill atoms
- **Files**: `shared/ui/atoms/IconButton.tsx`, `shared/ui/atoms/StatusPill.tsx`, `shared/ui/atoms/index.ts`
- **Tests**: `shared/ui/__tests__/IconButton.test.tsx` (AC-1, AC-2: label, press once, both variants, min 44×44, disabled), `shared/ui/__tests__/StatusPill.test.tsx` (AC-3: label + icon, three tones, no press handler, long label wraps)
- **Depends on**: none

## T3 — RoundButton caption and Button verification
- **Files**: `shared/ui/atoms/RoundButton.tsx`
- **Tests**: `shared/ui/__tests__/RoundButton.test.tsx` (AC-19 caption visible, caption press calls `onPress` once; AC-20 no caption unchanged), `shared/ui/__tests__/Button.test.tsx` (AC-28 destructive fill, `loading` shows indicator and ignores press, other variants unchanged). Button code changes only if a test shows a gap.
- **Depends on**: none

## T4 — SearchField and ListRow molecules
- **Files**: `shared/ui/molecules/SearchField.tsx`, `shared/ui/molecules/ListRow.tsx`, `shared/ui/molecules/index.ts`
- **Tests**: `shared/ui/__tests__/SearchField.test.tsx` (AC-4 label + typing, AC-5 clear button only when non-empty, clears and refocuses, AC-6 `editable={false}`, `maxLength`), `shared/ui/__tests__/ListRow.test.tsx` (AC-7 label, chevron, press once; AC-8 `external` marker replaces chevron, `danger` colour and container; AC-9 `value`; long label edge case; rapid double press calls twice)
- **Depends on**: none

## T5 — CheckboxField inline links
- **Files**: `shared/ui/molecules/checkbox-label.ts`, `shared/ui/molecules/CheckboxField.tsx`
- **Tests**: `shared/ui/__tests__/checkbox-label.test.ts` (splitter), `shared/ui/__tests__/CheckboxField.test.tsx` (AC-21 replaced and underlined links, AC-22 link press only calls link, rest/box toggles, AC-23 no `links` as before, unknown placeholder rendered literally)
- **Depends on**: none

## T6 — TextField multiline, counter, optional
- **Files**: `shared/ui/molecules/TextField.tsx`
- **Tests**: `shared/ui/__tests__/TextField.test.tsx` (AC-24 multiline min 4 lines and line breaks, AC-25 counter by code points, updates on change, AC-26 typed/pasted overflow truncated to 300 incl. 500-char paste and emoji at the border, AC-27 optional label appended only when `optional`; existing label/hint/error behaviour unchanged)
- **Depends on**: T1

## T7 — showActionSheet and confirmAction
- **Files**: `shared/ui/organisms/show-action-sheet.ts`, `shared/ui/organisms/confirm-action.ts`, `shared/ui/organisms/index.ts`
- **Tests**: `shared/ui/__tests__/show-action-sheet.test.ts` (AC-10 options, cancel index, destructive index, title; AC-11 item n only, cancel calls nothing; AC-12 Android `Alert.alert` fallback, no throw; empty `items` → only cancel), `shared/ui/__tests__/confirm-action.test.ts` (AC-13 buttons and styles, resolves `true`; AC-14 cancel and `onDismiss` resolve `false`, nothing else called)
- **Depends on**: none

## T8 — Toast and ToastProvider, mounted in AppProviders
- **Files**: `shared/ui/organisms/Toast.tsx`, `shared/ui/organisms/ToastProvider.tsx`, `shared/ui/organisms/index.ts`, `providers/AppProviders.tsx`
- **Tests**: `shared/ui/__tests__/Toast.test.tsx` with fake timers (AC-15 shown outside caller and gone after 3,000 ms, long text wraps; AC-16 replace and restart timer, one toast; AC-17 unmount clears timer; AC-18 `useToast` outside provider throws). `providers/__tests__/AppProviders.fail-fast.test.ts` must stay green.
- **Depends on**: none (index edit after T7 to avoid merge conflicts)

## T9 — Final check (AC-29)
- **Files**: none (fixes only if something fails)
- **Tests**: `npm run lint -w @gymbro/mobile`, `npm test -w @gymbro/mobile`, `npm run build` exit 0; grep changed/new `.tsx` for colour literals (`#`, `rgba(`) and visible string literals; `git diff package.json` shows no new dependency. Confirm the `ui/index.ts` barrels export all new components.
- **Depends on**: T1–T8
