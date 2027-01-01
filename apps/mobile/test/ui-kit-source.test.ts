// Tester test (GB-041, AC-29): no changed or new `.tsx` of the ticket holds
// hard-coded user-visible text or colour literals. Parsed with the TypeScript
// compiler so comments do not count.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const ROOT = join(__dirname, "..", "src");

const FILES = [
  "providers/AppProviders.tsx",
  "shared/ui/atoms/IconButton.tsx",
  "shared/ui/atoms/RoundButton.tsx",
  "shared/ui/atoms/StatusPill.tsx",
  "shared/ui/molecules/CheckboxField.tsx",
  "shared/ui/molecules/ListRow.tsx",
  "shared/ui/molecules/SearchField.tsx",
  "shared/ui/molecules/TextField.tsx",
  "shared/ui/organisms/Toast.tsx",
  "shared/ui/organisms/ToastProvider.tsx",
];

const COLOUR = /^(#[0-9a-f]{3,8}|(rgba?|hsla?)\(.*|white|black|red|yellow)$/i;
const TEXT_PROPS = /^(accessibilityLabel|accessibilityHint|placeholder|title)$/;
/** The check mark glyph of CheckboxField predates this ticket. */
const ALLOWED = ["✓"];

function isVisibleText(node: ts.Node): boolean {
  if (ts.isJsxText(node)) return node.text.trim() !== "";
  if (!ts.isStringLiteralLike(node) || node.text === "") return false;
  const parent = node.parent;
  if (ts.isJsxAttribute(parent)) return TEXT_PROPS.test(parent.name.getText());
  // `{"text"}` or `{cond ? "text" : ""}` as a JSX child.
  const holder = ts.isConditionalExpression(parent) ? parent.parent : parent;
  return ts.isJsxExpression(holder) && !ts.isJsxAttribute(holder.parent);
}

function violations(file: string): string[] {
  const source = ts.createSourceFile(
    file,
    readFileSync(join(ROOT, file), "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    const literal = ts.isStringLiteralLike(node) || ts.isJsxText(node);
    if (literal && !ALLOWED.includes(node.text)) {
      if (COLOUR.test(node.text) || isVisibleText(node)) {
        found.push(`${file}: ${JSON.stringify(node.text)}`);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe("UI kit source", () => {
  it.each(FILES)("AC-29 %s has no text or colour literal", (file) => {
    expect(violations(file)).toEqual([]);
  });
});
