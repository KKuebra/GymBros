// Script tests for package purity, dependencies and docs (spec GB-003 AC-7, AC-8, AC-9).
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(packageRoot, "src");

const read = (path) => readFileSync(path, "utf8");

// Block comments and whole-line `//` comments only, so "https://" in strings survives.
const stripComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const FORBIDDEN = [
  ["function", /\bfunction\b/],
  ["class", /\bclass\b/],
  ["arrow function", /=>/],
  ["process.env", /process\.env/],
  ["import from another package", /\bfrom\s+["'](?!\.\.?\/)/],
  ["dynamic import or require", /\b(import|require)\s*\(/],
  ["side-effect import", /\bimport\s+["'](?!\.\.?\/)/],
];

const findViolations = (source) =>
  FORBIDDEN.filter(([, pattern]) => pattern.test(stripComments(source))).map(
    ([name]) => name,
  );

// Recursive, so a later split into `src/<feature>/` is scanned too.
const sourceFiles = readdirSync(srcDir, { recursive: true }).filter(
  (path) => path.endsWith(".ts") && !path.split(sep).includes("__tests__"),
);

describe("purity", () => {
  it("AC-7 finds the contract source files outside __tests__", () => {
    expect(sourceFiles).toEqual(
      expect.arrayContaining(["index.ts", "problem.ts", "profile.ts"]),
    );
  });

  it.each(sourceFiles)(
    "AC-7 %s has no runtime logic or foreign import",
    (file) => {
      expect(findViolations(read(join(srcDir, file)))).toEqual([]);
    },
  );

  it("AC-7 the scan detects every forbidden construct", () => {
    const sample = [
      'import { x } from "react";',
      "export function f() {}",
      "export class C {}",
      "export const g = () => 1;",
      "export const e = process.env.X;",
      'export const m = import("./m.js");',
      'import "reflect-metadata";',
    ].join("\n");

    expect(findViolations(sample)).toEqual(FORBIDDEN.map(([name]) => name));
  });

  it("AC-7 the scan ignores comments and keeps URL strings", () => {
    const sample = [
      "/** A function-free class of values => none. */",
      "// process.env is never read",
      'export const URL_PREFIX = "https://example.org/";',
    ].join("\n");

    expect(findViolations(sample)).toEqual([]);
  });
});

describe("dependencies", () => {
  it("AC-8 packages/shared declares no dependencies", () => {
    const manifest = JSON.parse(read(join(packageRoot, "package.json")));

    expect(manifest.dependencies).toBeUndefined();
    expect(manifest.devDependencies).toBeUndefined();
    expect(manifest.peerDependencies).toBeUndefined();
    expect(manifest.optionalDependencies).toBeUndefined();
  });
});

describe("readme", () => {
  it("AC-9 mentions the M1 contract and the file layout", () => {
    const readme = read(join(packageRoot, "README.md"));

    expect(readme).toContain("M1 contract");
    for (const file of sourceFiles) {
      expect(readme).toContain(file);
    }
  });
});
