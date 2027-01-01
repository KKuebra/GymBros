import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const MODULE_ROOT = resolve(__dirname, "..");
const ZONE_LITERAL = /Europe\/Berlin|Asia\/Bangkok/;

function moduleSourceFiles(): string[] {
  return readdirSync(MODULE_ROOT, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".ts") && !path.includes("__tests__"))
    .map((path) => join(MODULE_ROOT, path));
}

describe("time zones in training-post code (AC-11)", () => {
  it("scans the module's source files", () => {
    expect(moduleSourceFiles()).toContain(
      join(MODULE_ROOT, "domain", "post-day.ts"),
    );
  });

  it("are never written as a literal, only taken from COUNTRY_TIME_ZONES", () => {
    const offenders = moduleSourceFiles().filter((file) =>
      ZONE_LITERAL.test(readFileSync(file, "utf8")),
    );

    expect(offenders).toEqual([]);
  });
});
