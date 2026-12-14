import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";

const appRoot = resolve(__dirname, "..");
const routeFile = join(appRoot, "src/app/index.tsx");
const STATUS_TEXT = "Die App wird gerade aufgebaut.";

function parseRoute(): ts.SourceFile {
  return ts.createSourceFile(
    routeFile,
    readFileSync(routeFile, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
}

function allNodes(root: ts.Node): ts.Node[] {
  const nodes: ts.Node[] = [];
  const visit = (node: ts.Node) => {
    nodes.push(node);
    ts.forEachChild(node, visit);
  };
  visit(root);
  return nodes;
}

const isStringLike = (node: ts.Node) =>
  ts.isStringLiteral(node) ||
  ts.isNoSubstitutionTemplateLiteral(node) ||
  ts.isTemplateExpression(node);

const isHookCall = (node: ts.Node) =>
  ts.isCallExpression(node) && /^use/.test(node.expression.getText());

const hasDefaultExport = (node: ts.Node) =>
  ts.isFunctionDeclaration(node) &&
  (node.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => join(dir, file));
}

describe("route src/app/index.tsx", () => {
  const source = parseRoute();
  const nodes = allNodes(source);

  it("AC-15 imports the placeholder screen from the placeholder feature", () => {
    const imports = source.statements
      .filter(ts.isImportDeclaration)
      .map((node) => (node.moduleSpecifier as ts.StringLiteral).text);

    expect(imports).toEqual(["@/features/placeholder"]);
  });

  it("AC-15 default-exports a component that renders PlaceholderScreen", () => {
    const exported = nodes.filter(hasDefaultExport);
    const rendered = allNodes(exported[0] ?? source)
      .filter(ts.isJsxSelfClosingElement)
      .map((node) => node.tagName.getText());

    expect(exported).toHaveLength(1);
    expect(rendered).toEqual(["PlaceholderScreen"]);
  });

  it("AC-15 has no StyleSheet, no hook call and no string besides import specifiers", () => {
    const styleSheets = nodes.filter(
      (node) => ts.isIdentifier(node) && node.text === "StyleSheet",
    );
    const strings = nodes.filter(
      (node) => isStringLike(node) && !ts.isImportDeclaration(node.parent),
    );
    const jsxTexts = nodes.filter(
      (node) => ts.isJsxText(node) && node.text.trim() !== "",
    );

    expect(styleSheets).toEqual([]);
    expect(nodes.filter(isHookCall)).toEqual([]);
    expect(strings.map((node) => node.getText())).toEqual([]);
    expect(jsxTexts.map((node) => node.getText())).toEqual([]);
  });

  it("AC-15 keeps the status text in the i18n resource file and in no .tsx file", () => {
    const resource = readFileSync(
      join(appRoot, "src/shared/i18n/locales/de.json"),
      "utf8",
    );
    const tsxWithText = tsxFiles(join(appRoot, "src")).filter((file) =>
      readFileSync(file, "utf8").includes(STATUS_TEXT),
    );

    expect(resource).toContain(STATUS_TEXT);
    expect(tsxWithText).toEqual([]);
  });
});
