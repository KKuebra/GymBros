import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const appRoot = resolve(__dirname, "..");
const repoRoot = resolve(appRoot, "../..");

// SHA-256 of the original logo, taken with:
//   git show 488676c:apps/Logo.jpeg | shasum -a 256
// A constant, because tests must not call git (the clan container mounts the
// worktree without its .git directory).
const ORIGINAL_LOGO_SHA256 =
  "b651cf7c843d0e5c683984ff58db4c6bc338192122ee60e8b99a61f0e2911a57";

type ExpoConfig = {
  name?: string;
  slug?: string;
  platforms?: string[];
  orientation?: string;
  userInterfaceStyle?: string;
  splash?: { image?: string; backgroundColor?: string };
  ios?: { infoPlist?: Record<string, unknown> };
};

const { expo } = JSON.parse(
  readFileSync(join(appRoot, "app.json"), "utf8"),
) as { expo: ExpoConfig };

describe("app.json", () => {
  it("AC-16 names the app GymBros with slug gymbro", () => {
    expect(expo.name).toBe("GymBros");
    expect(expo.slug).toBe("gymbro");
  });

  it("AC-16 targets ios and android only, dark, orientation not locked", () => {
    expect(expo.platforms).toEqual(["ios", "android"]);
    expect(expo.userInterfaceStyle).toBe("dark");
    expect(["portrait", "landscape"]).not.toContain(expo.orientation);
  });

  it("AC-16 declares German as the development language (WCAG 3.1.1)", () => {
    expect(expo.ios?.infoPlist?.CFBundleDevelopmentRegion).toBe("de");
  });

  it("AC-16 shows the logo on #000000 as splash", () => {
    expect(expo.splash?.image).toBe("./assets/logo.jpeg");
    expect(expo.splash?.backgroundColor).toBe("#000000");
  });

  it("AC-16 keeps the logo byte-identical in assets/ and removes apps/Logo.jpeg", () => {
    const logo = readFileSync(join(appRoot, "assets/logo.jpeg"));

    expect(createHash("sha256").update(logo).digest("hex")).toBe(
      ORIGINAL_LOGO_SHA256,
    );
    expect(existsSync(join(repoRoot, "apps/Logo.jpeg"))).toBe(false);
  });
});
