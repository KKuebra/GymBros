import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import {
  checkAcceptedVersion,
  checkTermsVersion,
  isTermsAcceptanceRequired,
  LEGACY_TERMS_VERSION,
} from "../domain/terms-rules";

const API_SOURCE_ROOT = resolve(__dirname, "../../..");
const CURRENT_VERSION_LITERAL = /["'`]2027-01["'`]/;

function nonTestSourceFiles(): string[] {
  return readdirSync(API_SOURCE_ROOT, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".ts"))
    .filter((path) => !path.includes("__tests__") && !path.endsWith(".spec.ts"))
    .map((path) => join(API_SOURCE_ROOT, path));
}

describe("CURRENT_TERMS_VERSION", () => {
  it("is the 2027-01 release of the terms", () => {
    expect(CURRENT_TERMS_VERSION).toBe("2027-01");
  });

  it("is never written as a literal in API source files", () => {
    const offenders = nonTestSourceFiles().filter((file) =>
      CURRENT_VERSION_LITERAL.test(readFileSync(file, "utf8")),
    );

    expect(offenders).toEqual([]);
  });
});

describe("isTermsAcceptanceRequired", () => {
  it("is false for the current version", () => {
    expect(isTermsAcceptanceRequired(CURRENT_TERMS_VERSION)).toBe(false);
  });

  it.each([LEGACY_TERMS_VERSION, "2026-01", "2027-02", ""])(
    "is true for the older, newer or other version %p",
    (stored) => {
      expect(isTermsAcceptanceRequired(stored)).toBe(true);
    },
  );
});

describe("checkAcceptedVersion", () => {
  it("accepts the current version", () => {
    expect(checkAcceptedVersion(CURRENT_TERMS_VERSION)).toBeUndefined();
  });

  it.each(["", "   "])("requires a value instead of %p", (version) => {
    expect(checkAcceptedVersion(version)).toBe("REQUIRED");
  });

  it.each([LEGACY_TERMS_VERSION, "2027-02", "abc", " 2027-01 "])(
    "reports %p as outdated",
    (version) => {
      expect(checkAcceptedVersion(version)).toBe("TERMS_VERSION_OUTDATED");
    },
  );
});

describe("checkTermsVersion (sign-up)", () => {
  it.each([CURRENT_TERMS_VERSION, LEGACY_TERMS_VERSION])(
    "accepts %p",
    (version) => {
      expect(checkTermsVersion(version)).toBeUndefined();
    },
  );

  it.each(["abc", "2027-02"])("reports %p as outdated", (version) => {
    expect(checkTermsVersion(version)).toBe("TERMS_VERSION_OUTDATED");
  });

  it.each(["", "  "])("reports %p as not accepted", (version) => {
    expect(checkTermsVersion(version)).toBe("TERMS_NOT_ACCEPTED");
  });
});
