// Tester edge cases for the placeholder app (GB-002, NFR-3, FR-7 fail-fast,
// FR-11 layout, FR-15 status bar).
import { isValidElement, type ReactElement } from "react";
import { resolve } from "node:path";
import { AppProviders } from "@/providers/AppProviders";
import { color, space } from "@/shared/theme";
import { renderRouter, screen } from "expo-router/testing-library";
import { StatusBar, StyleSheet } from "react-native";

const appDir = resolve(__dirname, "../../../app");
const VARIABLE = "EXPO_PUBLIC_API_BASE_URL";

type Instance = NonNullable<typeof screen.root>;

const flatStyle = (node: Instance): Record<string, unknown> =>
  (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, unknown>;

function ancestorsOf(node: Instance): Instance[] {
  const chain: Instance[] = [];
  for (let current = node.parent; current; current = current.parent) {
    chain.push(current);
  }
  return chain;
}

describe("placeholder app edge cases", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("NFR-3 makes no network request when the screen renders", async () => {
    // XMLHttpRequest does not exist in the jest-expo environment; fetch is the
    // only network API there.
    const fetchSpy = jest.spyOn(globalThis, "fetch");

    await renderRouter(appDir, { initialUrl: "/" });

    expect(screen.getByRole("image", { name: "GymBros" })).toBeTruthy();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("FR-11 centres logo and text and pads the screen with space.4", async () => {
    await renderRouter(appDir, { initialUrl: "/" });
    const logo = screen.getByRole("image", { name: "GymBros" });

    // The jest ScrollView mock keeps the content layout on the scroll view's
    // contentContainerStyle prop, not on the inner View.
    const scrollView = ancestorsOf(logo).find(
      (node) => node.props.contentContainerStyle !== undefined,
    );
    const container = (StyleSheet.flatten(
      scrollView?.props.contentContainerStyle,
    ) ?? {}) as Record<string, unknown>;
    expect(container.justifyContent).toBe("center");
    expect(container.alignItems).toBe("center");
    expect(container.padding).toBe(space[4]);
  });

  it("FR-11 fills the whole screen with color.bg.default", async () => {
    await renderRouter(appDir, { initialUrl: "/" });
    const logo = screen.getByRole("image", { name: "GymBros" });

    const filled = ancestorsOf(logo).find(
      (node) => flatStyle(node).backgroundColor === color.bg.default,
    );
    expect(filled).toBeDefined();
    expect(flatStyle(filled as Instance).flex).toBe(1);
  });

  it("FR-15 renders light status bar content", () => {
    // StatusBar renders no host element, so the providers' element tree is read.
    const tree = AppProviders({ children: null }) as ReactElement<{
      children: unknown[];
    }>;
    const statusBar = tree.props.children.find(
      (child): child is ReactElement<{ barStyle?: string }> =>
        isValidElement(child) && child.type === StatusBar,
    );

    expect(statusBar?.props.barStyle).toBe("light-content");
  });

  it("FR-7 fails at start when the base URL is invalid, without leaking it", () => {
    const original = process.env.EXPO_PUBLIC_API_BASE_URL;
    process.env.EXPO_PUBLIC_API_BASE_URL = "ftp://leak.example.com";
    let message = "<did not throw>";

    jest.isolateModules(() => {
      try {
        jest.requireActual("@/providers/AppProviders");
      } catch (error) {
        message = error instanceof Error ? error.message : String(error);
      }
    });
    if (original === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
    else process.env.EXPO_PUBLIC_API_BASE_URL = original;

    expect(message).toContain(VARIABLE);
    expect(message).not.toContain("leak.example.com");
  });
});
