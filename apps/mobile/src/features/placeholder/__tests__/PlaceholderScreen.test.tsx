import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { i18n } from "@/shared/i18n";
import de from "@/shared/i18n/locales/de.json";
import { color } from "@/shared/theme";
import { renderRouter, screen } from "expo-router/testing-library";
import { StyleSheet } from "react-native";
import { contrastRatio } from "@test/contrast";

type Instance = NonNullable<typeof screen.root>;

const appDir = resolve(__dirname, "../../../app");
const featureDir = resolve(__dirname, "..");
// AC-15 forbids the status text in any .tsx file, so it comes from the resource.
// Its exact German wording is asserted in i18n.test.ts and route-source.test.ts.
const STATUS_TEXT = de.placeholder.status;
const INTERACTIVE_ROLES = [
  "button",
  "link",
  "switch",
  "checkbox",
  "radio",
  "tab",
  "adjustable",
];

const flatStyle = (node: Instance): Record<string, unknown> =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;

function ancestorsAndSelf(node: Instance): Instance[] {
  const chain: Instance[] = [];
  for (let current: Instance | null = node; current; current = current.parent) {
    chain.push(current);
  }
  return chain;
}

function allNodes(): Instance[] {
  return screen.container.queryAll(() => true);
}

function textContent(node: Instance): string {
  return node.children
    .map((child) => (typeof child === "string" ? child : textContent(child)))
    .join("");
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes("__tests__"))
    .map((file) => join(dir, file));
}

function backgroundOf(node: Instance): unknown {
  return ancestorsAndSelf(node)
    .map((ancestor) => flatStyle(ancestor).backgroundColor)
    .find((value) => value !== undefined);
}

describe("PlaceholderScreen at route /", () => {
  beforeEach(async () => {
    await renderRouter(appDir, { initialUrl: "/" });
  });

  it("AC-11 shows the logo as image named GymBros and the status text in German", () => {
    expect(screen.getByRole("image", { name: "GymBros" })).toBeTruthy();
    expect(screen.getByText(STATUS_TEXT)).toBeTruthy();
    expect(i18n.language).toBe("de");
  });

  it("AC-11 contains nothing else readable", () => {
    const texts = allNodes()
      .filter((node) => node.type === "Text")
      .map(textContent);
    const labels = allNodes()
      .map((node) => node.props.accessibilityLabel as unknown)
      .filter((label) => label !== undefined);

    expect(texts).toEqual([STATUS_TEXT]);
    expect(labels).toEqual(["GymBros"]);
  });

  it("AC-12 has no interactive element", () => {
    const interactive = allNodes().filter((node) => {
      const role = (node.props.accessibilityRole ?? node.props.role) as unknown;
      return (
        INTERACTIVE_ROLES.includes(role as string) ||
        typeof node.props.onPress === "function"
      );
    });

    expect(interactive).toEqual([]);
  });

  it("AC-13 lets the text scale and grow without fixed sizes on its ancestors", () => {
    const text = screen.getByText(STATUS_TEXT);
    const fixedSizes = ancestorsAndSelf(text).flatMap((node) => {
      const style = flatStyle(node);
      return ["height", "maxHeight", "width", "minWidth"].filter(
        (key) => style[key] !== undefined,
      );
    });

    expect(text.props.allowFontScaling).not.toBe(false);
    const multiplier = text.props.maxFontSizeMultiplier as number | undefined;
    if (multiplier !== undefined) expect(multiplier).toBeGreaterThanOrEqual(2);
    expect(fixedSizes).toEqual([]);
  });

  it("AC-13 uses no animation in the screen source", () => {
    const animated = sourceFiles(featureDir).filter((file) =>
      /Animated|Reanimated|LayoutAnimation/.test(readFileSync(file, "utf8")),
    );

    expect(animated).toEqual([]);
  });

  it("AC-14 renders the text with at least 4.5:1 contrast on color.bg.default", () => {
    const text = screen.getByText(STATUS_TEXT);
    const foreground = flatStyle(text).color as string;
    const background = backgroundOf(text) as string;

    expect(background).toBe(color.bg.default);
    expect(foreground).toBe(color.text.primary);
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
