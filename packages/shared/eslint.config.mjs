// packages/shared/eslint.config.mjs — contract types and constants only.
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import {
  cleanCodeRules,
  sharedPackageBoundaries,
  testOverrides,
} from "../../eslint/team-rules.mjs";

export default defineConfig([
  globalIgnores(["dist/", "node_modules/", "coverage/"]),
  {
    files: ["**/*.ts"],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: cleanCodeRules,
  },
  ...sharedPackageBoundaries,
  testOverrides,
]);
