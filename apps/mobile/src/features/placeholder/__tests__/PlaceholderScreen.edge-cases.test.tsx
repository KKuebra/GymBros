// Tester edge cases for the placeholder app (GB-002, NFR-3, FR-7 fail-fast).
import { resolve } from "node:path";
import { renderRouter, screen } from "expo-router/testing-library";

const appDir = resolve(__dirname, "../../../app");
const VARIABLE = "EXPO_PUBLIC_API_BASE_URL";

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
    process.env.EXPO_PUBLIC_API_BASE_URL = original;

    expect(message).toContain(VARIABLE);
    expect(message).not.toContain("leak.example.com");
  });
});
