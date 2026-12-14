import { APP_LANGUAGE, i18n } from "../index";

describe("i18n", () => {
  it("is initialised with German as the only language", () => {
    expect(APP_LANGUAGE).toBe("de");
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.language).toBe("de");
  });

  it("resolves the app name and the level form title in German", () => {
    expect(i18n.t("common.appName")).toBe("GymBros");
    expect(i18n.t("levels.title")).toBe(
      "Lass uns dein Fitnesslevel herausfinden",
    );
  });
});
