import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { sourceFiles } from "./source-files";

const SRC = join(__dirname, "..", "src");

const HEART_ICON = /["'`][a-z-]*heart[a-z-]*["'`]/;
// "fitness" is also a sport id, so only icon positions and the outline name count.
const FITNESS_ICON =
  /\b(?:name|icon|outline|filled)\s*[=:]\s*\{?\s*["']fitness["']|["']fitness-outline["']/;

const filesWith = (pattern: RegExp) =>
  sourceFiles(SRC)
    .filter((file) => pattern.test(readFileSync(file, "utf8")))
    .map((file) => relative(SRC, file));

describe("icon names", () => {
  it("AC-2 has no heart icon", () => {
    expect(filesWith(HEART_ICON)).toEqual([]);
  });

  it("AC-2 does not use the fitness icon, its glyph is a heart", () => {
    expect(filesWith(FITNESS_ICON)).toEqual([]);
  });

  it("AC-2 finds the forbidden icons where they would be used", () => {
    expect('outline: "heart-outline"').toMatch(HEART_ICON);
    expect('<Ionicons name="fitness" />').toMatch(FITNESS_ICON);
    expect('sportId: "fitness"').not.toMatch(FITNESS_ICON);
  });
});
