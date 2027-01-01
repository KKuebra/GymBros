import { SUPPORTED_LOCALES } from "../../contracts/account.js";
import { CURRENT_TERMS_VERSION } from "../../contracts/common.js";
import {
  COUNTRY_TIME_ZONES,
  GYM_CITY_MAX,
  GYM_ERROR_CODES,
  GYM_NAME_MAX,
  GYM_SEARCH_LIMIT,
  GYM_SEARCH_QUERY_MAX,
  GYM_SEARCH_QUERY_MIN,
  MAX_PENDING_GYMS_PER_USER,
  SUPPORTED_COUNTRIES,
} from "../gym-catalog.js";
import {
  REPORT_COMMENT_MAX,
  REPORT_REASONS,
  REPORT_TYPES,
} from "../reports.js";

describe("gym catalog constants (AC-11)", () => {
  it("supports Germany and Thailand", () => {
    expect(SUPPORTED_COUNTRIES).toEqual(["DE", "TH"]);
  });

  it("maps each country to its time zone", () => {
    expect(COUNTRY_TIME_ZONES).toEqual({
      DE: "Europe/Berlin",
      TH: "Asia/Bangkok",
    });
  });

  it("has a time zone for exactly the supported countries", () => {
    expect(Object.keys(COUNTRY_TIME_ZONES).sort()).toEqual(
      [...SUPPORTED_COUNTRIES].sort(),
    );
  });

  it("supports German and English", () => {
    expect(SUPPORTED_LOCALES).toEqual(["de", "en"]);
  });

  it.each([
    ["GYM_SEARCH_QUERY_MIN", GYM_SEARCH_QUERY_MIN, 3],
    ["GYM_SEARCH_QUERY_MAX", GYM_SEARCH_QUERY_MAX, 60],
    ["GYM_SEARCH_LIMIT", GYM_SEARCH_LIMIT, 20],
    ["GYM_NAME_MAX", GYM_NAME_MAX, 80],
    ["GYM_CITY_MAX", GYM_CITY_MAX, 80],
    ["MAX_PENDING_GYMS_PER_USER", MAX_PENDING_GYMS_PER_USER, 3],
    ["REPORT_COMMENT_MAX", REPORT_COMMENT_MAX, 300],
  ])("sets %s to %i", (_name, actual, expected) => {
    expect(actual).toBe(expected);
  });

  it("names the gym error codes the app branches on (GB-029)", () => {
    expect(GYM_ERROR_CODES).toEqual({
      PENDING_GYM_LIMIT: "PENDING_GYM_LIMIT",
      INVALID_CHARACTERS: "INVALID_CHARACTERS",
    });
  });
});

describe("report constants", () => {
  it("lists the report types and reasons", () => {
    expect(REPORT_TYPES).toEqual(["user", "post", "message", "chat"]);
    expect(REPORT_REASONS).toEqual([
      "harassment",
      "sexual",
      "spam_fake",
      "underage",
      "other",
    ]);
  });
});

describe("terms version", () => {
  it("is the version every account must accept since GB-033", () => {
    expect(CURRENT_TERMS_VERSION).toBe("2027-01");
  });
});
