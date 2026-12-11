import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";

// Runs the app ESLint config (without type information, see
// eslint-snippet.config.mjs) on a snippet passed via stdin, as if the snippet
// were the file at `filePath` (relative to apps/mobile).
const appRoot = resolve(__dirname, "..");
const eslintBin = join(
  dirname(require.resolve("eslint/package.json")),
  "bin/eslint.js",
);
const snippetConfig = join(__dirname, "eslint-snippet.config.mjs");

type LintMessage = { readonly ruleId: string | null; readonly message: string };
type LintResult = {
  readonly exitCode: number | null;
  readonly messages: readonly LintMessage[];
};

function lint(filePath: string, code: string): LintResult {
  const result = spawnSync(
    process.execPath,
    [
      eslintBin,
      "--config",
      snippetConfig,
      "--format",
      "json",
      "--stdin",
      "--stdin-filename",
      filePath,
    ],
    { cwd: appRoot, input: code, encoding: "utf8" },
  );
  // Exit code 2 means ESLint itself failed (config or crash), not a rule error.
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`ESLint failed to run: ${result.stderr}`);
  }
  const [file] = JSON.parse(result.stdout) as [{ messages: LintMessage[] }];
  const messages = file.messages.map(({ ruleId, message }) => ({
    ruleId,
    message,
  }));
  return { exitCode: result.status, messages };
}

const ruleIds = (result: LintResult) => result.messages.map((m) => m.ruleId);

const FEATURE_FILE = "src/features/placeholder/x.tsx";
const THEME_FILE = "src/shared/theme/x.ts";

const textWith = (attribute: string) =>
  [
    'import { Text } from "react-native";',
    `export const Sample = () => <Text ${attribute}>a</Text>;`,
    "",
  ].join("\n");

jest.setTimeout(120_000);

describe("app lint rules", () => {
  it.each(['"#FFE600"', '"rgb(0,0,0)"'])(
    "AC-8 colour literal %s fails in a feature file",
    (literal) => {
      const result = lint(FEATURE_FILE, `export const x = ${literal};\n`);

      expect(result.exitCode).toBe(1);
      expect(ruleIds(result)).toEqual(["no-restricted-syntax"]);
    },
  );

  it.each(['"#FFE600"', '"rgb(0,0,0)"'])(
    "AC-8 colour literal %s passes in src/shared/theme",
    (literal) => {
      const result = lint(THEME_FILE, `export const x = ${literal};\n`);

      expect(result).toEqual({ exitCode: 0, messages: [] });
    },
  );

  it.each(["allowFontScaling={false}", "maxFontSizeMultiplier={1.5}"])(
    "AC-9 %s fails",
    (attribute) => {
      const result = lint(FEATURE_FILE, textWith(attribute));

      expect(result.exitCode).toBe(1);
      expect(ruleIds(result)).toEqual(["no-restricted-syntax"]);
    },
  );

  it("AC-9 maxFontSizeMultiplier={2} passes", () => {
    const result = lint(FEATURE_FILE, textWith("maxFontSizeMultiplier={2}"));

    expect(result).toEqual({ exitCode: 0, messages: [] });
  });

  it("AC-10 shared importing @/features fails with the boundary message", () => {
    const code = [
      'import { PlaceholderScreen } from "@/features/placeholder";',
      "export const screen = PlaceholderScreen;",
      "",
    ].join("\n");

    const result = lint("src/shared/lib/x.ts", code);

    expect(result.exitCode).toBe(1);
    expect(ruleIds(result)).toEqual(["no-restricted-imports"]);
    expect(result.messages[0]?.message).toContain(
      "shared/ must not depend on features or routes.",
    );
  });
});
