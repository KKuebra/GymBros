// Tester checks for the app configuration (GB-002, AC-1, AC-21, FR-15, NFR-2).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
// Transitive dependency of `expo`; it is what `npx expo config` evaluates.
// Test-only use, no new dependency is declared.
import { getConfig } from "@expo/config";

const appRoot = resolve(__dirname, "..");
const repoRoot = resolve(appRoot, "../..");

const readJson = (file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;

describe("app configuration, tester checks", () => {
  it("AC-1 @gymbro/mobile is a private workspace matched by apps/*", () => {
    const root = readJson(join(repoRoot, "package.json"));
    const app = readJson(join(appRoot, "package.json"));

    expect(root.workspaces).toContain("apps/*");
    expect(app).toMatchObject({ name: "@gymbro/mobile", private: true });
  });

  it("AC-21 FR-15 the Expo config resolves with the expected values", () => {
    const { exp } = getConfig(appRoot, { skipSDKVersionRequirement: true });

    expect(exp).toMatchObject({
      name: "GymBros",
      slug: "gymbro",
      userInterfaceStyle: "dark",
      platforms: ["ios", "android"],
      splash: { image: "./assets/logo.jpeg", backgroundColor: "#000000" },
    });
    expect(exp.sdkVersion).toMatch(/^58\./);
  });

  it("NFR-2 adds no cleartext or ATS exception to the native config", () => {
    const raw = readFileSync(join(appRoot, "app.json"), "utf8");

    expect(raw).not.toMatch(/NSAppTransportSecurity|NSAllowsArbitraryLoads/);
    expect(raw).not.toMatch(/usesCleartextTraffic|networkSecurityConfig/);
  });
});
