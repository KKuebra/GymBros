import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const appRoot = resolve(__dirname, "..");
const repoRoot = resolve(appRoot, "../..");

type Basis =
  | "stack ADR"
  | "React Native with Expo (stack ADR)"
  | "peer of expo-router"
  | "peer of react-native-reanimated (stack ADR)"
  | "approved team setup (ESLint + react-hooks, stack ADR)"
  | "explicit approval, 2026-12-10"
  | "explicit approval, 2026-12-15";

// Every dependency of apps/mobile with its installed version and why it is
// allowed (spec FR-17, docs/shared/tickets/GB-002/setup.md).
const ALLOWLIST: Record<string, { version: string; basis: Basis }> = {
  expo: { version: "58.1.2", basis: "stack ADR" },
  "expo-router": { version: "58.0.35", basis: "stack ADR" },
  "react-native-safe-area-context": { version: "5.11.1", basis: "stack ADR" },
  i18next: { version: "27.2.12", basis: "stack ADR" },
  "react-i18next": { version: "18.0.3", basis: "stack ADR" },
  react: { version: "19.3.0", basis: "React Native with Expo (stack ADR)" },
  "react-native": {
    version: "0.88.2",
    basis: "React Native with Expo (stack ADR)",
  },
  "expo-constants": { version: "58.0.16", basis: "peer of expo-router" },
  "expo-linking": { version: "58.0.17", basis: "peer of expo-router" },
  "react-native-screens": { version: "4.31.0", basis: "peer of expo-router" },
  "@tanstack/react-query": { version: "5.108.7", basis: "stack ADR" },
  "expo-secure-store": { version: "58.0.4", basis: "stack ADR" },
  "expo-image-picker": { version: "58.0.10", basis: "stack ADR" },
  "expo-image": { version: "58.0.19", basis: "stack ADR" },
  "expo-image-manipulator": { version: "58.0.16", basis: "stack ADR" },
  "react-native-gesture-handler": { version: "3.3.0", basis: "stack ADR" },
  "react-native-reanimated": { version: "4.7.1", basis: "stack ADR" },
  "react-native-worklets": {
    version: "0.13.0",
    basis: "peer of react-native-reanimated (stack ADR)",
  },
  "jest-expo": { version: "58.0.16", basis: "stack ADR" },
  "@testing-library/react-native": { version: "14.1.1", basis: "stack ADR" },
  "eslint-plugin-react-hooks": {
    version: "7.1.1",
    basis: "approved team setup (ESLint + react-hooks, stack ADR)",
  },
  "@expo/vector-icons": {
    version: "15.1.1",
    basis: "explicit approval, 2026-12-15",
  },
  "@react-native-community/datetimepicker": {
    version: "9.2.1",
    basis: "explicit approval, 2026-12-15",
  },
  "expo-linear-gradient": {
    version: "58.0.4",
    basis: "explicit approval, 2026-12-15",
  },
  "@types/react": {
    version: "19.3.3",
    basis: "explicit approval, 2026-12-10",
  },
};

// Dependency names at commit 488676c (constant: tests must not call git).
const ROOT_NAMES_AT_488676C = [
  "@eslint/js",
  "@types/jest",
  "@types/node",
  "eslint",
  "jest",
  "prettier",
  "ts-jest",
  "typescript",
  "typescript-eslint",
];
const SHARED_NAMES_AT_488676C: string[] = [];

type PackageJson = {
  version?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

const readJson = (file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as PackageJson;

const dependencyNames = (pkg: PackageJson) =>
  [
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ].sort();

// `npm ci` installs exactly the lockfile, so the lockfile is the installed state.
const lockPackages = (
  JSON.parse(readFileSync(join(repoRoot, "package-lock.json"), "utf8")) as {
    packages: Record<string, { version?: string }>;
  }
).packages;

function installedVersion(name: string): string | undefined {
  const entry =
    lockPackages[`apps/mobile/node_modules/${name}`] ??
    lockPackages[`node_modules/${name}`];
  return entry?.version;
}

describe("dependencies", () => {
  it("AC-20 apps/mobile declares only allowlisted packages", () => {
    const names = dependencyNames(readJson(join(appRoot, "package.json")));

    expect(names).toEqual(Object.keys(ALLOWLIST).sort());
  });

  it.each(Object.entries(ALLOWLIST))(
    "AC-20 %s is installed in the recorded version",
    (name, { version }) => {
      expect(installedVersion(name)).toBe(version);
    },
  );

  it("AC-20 names @types/react as explicitly approved", () => {
    expect(ALLOWLIST["@types/react"]?.basis).toBe(
      "explicit approval, 2026-12-10",
    );
  });

  it("AC-20 adds no dependency to the root or packages/shared", () => {
    const root = dependencyNames(readJson(join(repoRoot, "package.json")));
    const shared = dependencyNames(
      readJson(join(repoRoot, "packages/shared/package.json")),
    );

    expect(root.filter((n) => !ROOT_NAMES_AT_488676C.includes(n))).toEqual([]);
    expect(shared.filter((n) => !SHARED_NAMES_AT_488676C.includes(n))).toEqual(
      [],
    );
  });

  it("AC-20 resolves expo to SDK 58 in package-lock.json", () => {
    expect(installedVersion("expo")).toMatch(/^58\./);
  });
});
