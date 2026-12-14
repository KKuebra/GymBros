// Test-only ESLint config for test/lint-rules.test.ts: the real app config with
// type information switched off. Snippets linted via --stdin are not on disk, so
// the TypeScript project service cannot find them; the rules under test
// (colour literals, font scaling, import boundaries) are syntax-only.
import tseslint from "typescript-eslint";
import appConfig from "../eslint.config.mjs";

export default [
  ...appConfig,
  {
    files: ["**/*.{ts,tsx}"],
    ...tseslint.configs.disableTypeChecked,
  },
];
