// apps/api/eslint.config.mjs — NestJS
// Source: ~/.claude/kuebras-clan/templates/lint/eslint.config.api.mjs
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import {
  apiBoundaries,
  cleanCodeRules,
  testOverrides,
} from "../../eslint/team-rules.mjs";

export default defineConfig([
  globalIgnores([
    "dist/",
    "node_modules/",
    "coverage/",
    "src/database/generated/",
  ]),
  {
    files: ["**/*.ts"],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: cleanCodeRules,
  },
  ...apiBoundaries,
  testOverrides,
  {
    files: ["test/**/*.ts"],
    rules: { "max-lines-per-function": "off" },
  },
]);
