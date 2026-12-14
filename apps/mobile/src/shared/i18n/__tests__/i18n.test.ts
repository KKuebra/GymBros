import { APP_LANGUAGE, i18n } from "../index";

describe("i18n", () => {
  it("is initialised with German as the only language", () => {
    expect(APP_LANGUAGE).toBe("de");
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.language).toBe("de");
  });

  it("resolves the app name and the placeholder status in German", () => {
    expect(i18n.t("common.appName")).toBe("GymBros");
    expect(i18n.t("placeholder.status")).toBe("Die App wird gerade aufgebaut.");
  });
});
