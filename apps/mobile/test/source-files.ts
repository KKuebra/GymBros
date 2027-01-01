// Lists the TypeScript files below a folder, for tests that scan the source.
import { readdirSync } from "node:fs";
import { join } from "node:path";

const SKIPPED_FOLDERS = ["node_modules", "dist", ".expo", "coverage"];

export function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory())
      return SKIPPED_FOLDERS.includes(entry.name) ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}
