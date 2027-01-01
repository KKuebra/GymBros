import { DEFAULT_LOCALE, toAppLocale } from "../app-locale";

describe("toAppLocale", () => {
  it.each(["de", "en"])("keeps the supported locale %p", (value) => {
    expect(toAppLocale(value)).toBe(value);
  });

  it.each(["th", "EN", "", "en-US"])(
    "falls back to the default for %p",
    (value) => {
      expect(toAppLocale(value)).toBe(DEFAULT_LOCALE);
    },
  );

  it("uses German as the default", () => {
    expect(DEFAULT_LOCALE).toBe("de");
  });
});
