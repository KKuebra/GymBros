// apps/mobile/eslint.config.mjs — Expo app (React Native, Expo Router)
// Same shape as apps/api and packages/shared, plus the app rules of FR-10.
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";
import {
  appBoundaries,
  cleanCodeRules,
  testOverrides,
} from "../../eslint/team-rules.mjs";

// Text must scale to 200 % (WCAG 1.4.4, styleguide §6).
const fontScalingRestrictions = [
  {
    selector:
      'JSXAttribute[name.name="allowFontScaling"][value.expression.value=false]',
    message: "Never disable font scaling (styleguide §6, WCAG 1.4.4).",
  },
  {
    selector:
      'JSXAttribute[name.name="maxFontSizeMultiplier"] > JSXExpressionContainer > Literal[value<2]',
    message: "maxFontSizeMultiplier must be unset or at least 2 (styleguide §6).",
  },
];

// Colour values live in src/shared/theme only (styleguide §2).
const colourMessage =
  "Colour literals belong in src/shared/theme; use a semantic token.";
const hexColour = "/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/";
const functionalColour = "/^\\s*(rgba?|hsla?)\\(/i";
const colourRestrictions = [
  { selector: `Literal[value=${hexColour}]`, message: colourMessage },
  { selector: `Literal[value=${functionalColour}]`, message: colourMessage },
  {
    selector: `TemplateElement[value.raw=${hexColour}]`,
    message: colourMessage,
  },
  {
    selector: `TemplateElement[value.raw=${functionalColour}]`,
    message: colourMessage,
  },
];

export default defineConfig([
  globalIgnores([
    "dist/",
    "node_modules/",
    "coverage/",
    ".expo/",
    "expo-env.d.ts",
    "*.config.js",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...cleanCodeRules,
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...colourRestrictions,
        ...fontScalingRestrictions,
      ],
    },
  },
  // Later object wins for the same rule: the theme keeps the font rules only.
  {
    files: ["src/shared/theme/**/*.{ts,tsx}"],
    rules: { "no-restricted-syntax": ["error", ...fontScalingRestrictions] },
  },
  ...appBoundaries,
  testOverrides,
  {
    files: ["test/**/*.ts"],
    rules: { "max-lines-per-function": "off" },
  },
]);
