// Tester edge cases for the app lint rules (GB-002, FR-10 a–d, AC-8, AC-9).
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";

const appRoot = resolve(__dirname, "..");
const eslintBin = join(
  dirname(require.resolve("eslint/package.json")),
  "bin/eslint.js",
);
const snippetConfig = join(__dirname, "eslint-snippet.config.mjs");

type LintMessage = { readonly ruleId: string | null };

function ruleIdsOf(filePath: string, code: string): Array<string | null> {
  const result = spawnSync(
    process.execPath,
    [
      eslintBin,
      ...["--config", snippetConfig, "--format", "json"],
      ...["--stdin", "--stdin-filename", filePath],
    ],
    { cwd: appRoot, input: code, encoding: "utf8" },
  );
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`ESLint failed to run: ${result.stderr}`);
  }
  const [file] = JSON.parse(result.stdout) as [{ messages: LintMessage[] }];
  return file.messages.map((message) => message.ruleId);
}

const FEATURE_FILE = "src/features/placeholder/x.tsx";

jest.setTimeout(120_000);

describe("app lint rules, edge cases", () => {
  it.each([
    'export const x = "#fff";\n',
    'export const x = "rgba(0, 0, 0, 0.5)";\n',
    'export const x = "hsl(0, 0%, 0%)";\n',
    "export const x = `#FFE600`;\n",
    [
      'import { Text } from "react-native";',
      'export const S = () => <Text selectionColor="#FFE600">a</Text>;',
      "",
    ].join("\n"),
  ])("FR-10a AC-8 rejects the colour literal in %p", (code) => {
    expect(ruleIdsOf(FEATURE_FILE, code)).toEqual(["no-restricted-syntax"]);
  });

  it("FR-10a AC-8 rejects a colour literal in a route file", () => {
    const code = 'export const x = "#000000";\n';

    expect(ruleIdsOf("src/app/x.tsx", code)).toEqual(["no-restricted-syntax"]);
  });

  it("FR-10c AC-9 rejects maxFontSizeMultiplier={1}", () => {
    const code = [
      'import { Text } from "react-native";',
      "export const S = () => <Text maxFontSizeMultiplier={1}>a</Text>;",
      "",
    ].join("\n");

    expect(ruleIdsOf(FEATURE_FILE, code)).toEqual(["no-restricted-syntax"]);
  });

  it("FR-10d rejects a hook called conditionally (rules-of-hooks)", () => {
    const code = [
      'import { useState } from "react";',
      "export function Sample({ on }: { on: boolean }) {",
      "  if (on) useState(0);",
      "  return null;",
      "}",
      "",
    ].join("\n");

    expect(ruleIdsOf(FEATURE_FILE, code)).toContain("react-hooks/rules-of-hooks");
  });

  it("FR-10d rejects a missing effect dependency (exhaustive-deps)", () => {
    const code = [
      'import { useEffect } from "react";',
      "export function Sample({ id }: { id: string }) {",
      "  useEffect(() => {",
      "    console.info(id);",
      "  }, []);",
      "  return null;",
      "}",
      "",
    ].join("\n");

    expect(ruleIdsOf(FEATURE_FILE, code)).toContain("react-hooks/exhaustive-deps");
  });
});
