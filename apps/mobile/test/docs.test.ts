import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const appRoot = resolve(__dirname, "..");
const repoRoot = resolve(appRoot, "../..");

const read = (file: string) => readFileSync(file, "utf8");

function section(markdown: string, heading: string): string {
  const start = markdown.indexOf(heading);
  const next = markdown.indexOf("\n## ", start + heading.length);
  return start < 0 ? "" : markdown.slice(start, next < 0 ? undefined : next);
}

describe("docs", () => {
  it("AC-21 onboarding §2 copies the app .env and starts the app", () => {
    const setUp = section(
      read(join(repoRoot, "docs/onboarding.md")),
      "## 2. Set up",
    );

    expect(setUp).toContain("cp apps/mobile/.env.example apps/mobile/.env");
    expect(setUp).toContain("npx expo start");
  });

  it("AC-21 README names the variable, Node 26 and the scripts", () => {
    const readme = read(join(appRoot, "README.md"));

    expect(readme).toContain("EXPO_PUBLIC_API_BASE_URL");
    expect(readme).toContain("Node 26");
    for (const script of ["lint", "typecheck", "test", "build"]) {
      expect(readme).toContain(`\`${script}\``);
    }
  });

  it("root README describes the scaffolded app and links its README", () => {
    const readme = read(join(repoRoot, "README.md"));
    const appRow = readme
      .split("\n")
      .find((line) => line.startsWith("| `apps/mobile` |"));

    expect(appRow).toBeDefined();
    expect(appRow).not.toContain("not scaffolded");
    expect(appRow).toContain("Expo SDK 58");
    expect(appRow).toContain("apps/mobile/README.md");
  });

  it("AC-6 .env.example documents the variable with a comment and no secret", () => {
    const lines = read(join(appRoot, ".env.example")).split("\n");
    const index = lines.findIndex((line) =>
      line.startsWith("EXPO_PUBLIC_API_BASE_URL="),
    );

    expect(index).toBeGreaterThan(0);
    expect(lines[index - 1]).toMatch(/^#/);
    expect(lines[index]).toMatch(/^EXPO_PUBLIC_API_BASE_URL=https?:\/\/[^\s@]+$/);
    expect(lines.filter((line) => /=/.test(line) && !line.startsWith("#")))
      .toHaveLength(1);
  });
});
