import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const API_ROOT = resolve(__dirname, "../../..");
const REPO_ROOT = resolve(API_ROOT, "../..");
const OLD_NAME = "GymBros";

const CONFIG_FILES = [
  join(API_ROOT, ".env.example"),
  join(REPO_ROOT, "infra/docker-compose.prod.yml"),
  join(REPO_ROOT, "infra/.env.example"),
];

/** Source files of the API; tests with their own sample senders and generated code are excluded. */
function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      const skipped = entry.name === "__tests__" || entry.name === "generated";
      return skipped ? [] : sourceFiles(path);
    }
    return entry.name.endsWith(".spec.ts") ? [] : [path];
  });
}

describe("product name GymBro in mail and sender texts", () => {
  const files = [...sourceFiles(join(API_ROOT, "src")), ...CONFIG_FILES];

  it("checks the API sources and the config files", () => {
    expect(files.length).toBeGreaterThan(CONFIG_FILES.length);
  });

  it(`never says ${OLD_NAME}`, () => {
    const offenders = files
      .filter((file) => readFileSync(file, "utf8").includes(OLD_NAME))
      .map((file) => relative(REPO_ROOT, file));

    expect(offenders).toEqual([]);
  });
});
