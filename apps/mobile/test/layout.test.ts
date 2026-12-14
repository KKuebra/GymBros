import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const sharedRoot = resolve(__dirname, "../src/shared");
const SHARED_FOLDERS = ["ui", "api", "config", "i18n", "theme", "lib"];
const EMPTY_FOLDERS = ["ui", "api", "lib"];

describe("src/shared layout", () => {
  it.each(SHARED_FOLDERS)("FR-3 has the folder src/shared/%s", (folder) => {
    expect(existsSync(join(sharedRoot, folder))).toBe(true);
  });

  it.each(EMPTY_FOLDERS)("FR-3 keeps src/shared/%s with a .gitkeep", (folder) => {
    expect(existsSync(join(sharedRoot, folder, ".gitkeep"))).toBe(true);
  });
});
