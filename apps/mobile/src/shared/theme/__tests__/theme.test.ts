import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { color, radius, size, space } from "../index";

// docs/styleguide.md is the contract for every token (styleguide intro).
const styleguide = readFileSync(
  resolve(__dirname, "../../../../../../docs/styleguide.md"),
  "utf8",
);

type Tree = { readonly [key: string]: string | Tree };

function styleguideColours(): Array<[string, string]> {
  // §2 hex values and the overlay values of §12.1 (`rgba(...)`).
  const row =
    /^\| `color\.([\w.]+)` \| `(#[0-9A-Fa-f]{6}|rgba\([\d.,]+\))` \|/gm;
  return [...styleguide.matchAll(row)].map((match) => [
    match[1] ?? "",
    match[2] ?? "",
  ]);
}

// Styleguide name → object path; a group resolves to its `.default` leaf.
function resolveToken(tree: Tree, name: string): string | undefined {
  let node: string | Tree | undefined = tree;
  for (const key of name.split(".")) {
    node = typeof node === "object" ? node[key] : undefined;
  }
  return typeof node === "object" ? (node.default as string) : node;
}

function leaves(tree: Tree): string[] {
  return Object.values(tree).flatMap((value) =>
    typeof value === "string" ? [value] : leaves(value),
  );
}

function tableNumbers(token: string): number[] {
  const line = styleguide.split("\n").find((l) => l.startsWith(`| \`${token}`));
  const cell = line?.split("|")[2] ?? "";
  const values = cell.split("(")[0] ?? "";
  return (values.match(/\d+/g) ?? []).map(Number);
}

describe("theme", () => {
  const rows = styleguideColours();

  it("AC-7 finds the colour tables of styleguide §2 and §12.1", () => {
    expect(rows.length).toBeGreaterThanOrEqual(15);
  });

  it("AC-7 defines every colour token of styleguide §2 and §12.1 with its exact value", () => {
    for (const [name, value] of rows) {
      expect({ name, value: resolveToken(color, name) }).toEqual({
        name,
        value,
      });
    }
  });

  it("AC-7 has no colour value besides the styleguide tokens", () => {
    expect(leaves(color)).toHaveLength(rows.length);
  });

  it("AC-7 matches space.1..8, the radii and size.touch.min of styleguide §7", () => {
    expect(Object.values(space)).toEqual(tableNumbers("space.1"));
    expect([radius.s, radius.m, radius.l, radius.pill]).toEqual(
      tableNumbers("radius.s"),
    );
    expect(size.touch.min).toBe(48);
    expect(tableNumbers("size.touch.min")).toEqual([48]);
  });
});
