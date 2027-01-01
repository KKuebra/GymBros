import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { i18n } from "@/shared/i18n";
import { sourceFiles } from "./source-files";

const appRoot = resolve(__dirname, "..");
// Built from two parts, because this file is scanned too.
const OLD_NAME = ["Gym", "Bros"].join("");

const read = (file: string) => readFileSync(file, "utf8");

type AppJson = {
  readonly expo: {
    readonly name: string;
    readonly plugins: readonly (string | readonly [string, unknown])[];
  };
};

const { expo } = JSON.parse(read(join(appRoot, "app.json"))) as AppJson;

describe("app name", () => {
  it("AC-20 does not use the old name in texts, config or source", () => {
    const files = [
      join(appRoot, "app.json"),
      join(appRoot, "src/shared/i18n/locales/de.json"),
      ...sourceFiles(appRoot),
    ];

    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((file) => read(file).includes(OLD_NAME))).toEqual([]);
  });

  it("AC-20 asks for camera and photos as GymBro", () => {
    const imagePicker = expo.plugins.find(
      (plugin) => plugin[0] === "expo-image-picker",
    );

    expect(imagePicker?.[1]).toMatchObject({
      cameraPermission:
        "GymBro braucht die Kamera, damit du ein Trainingsfoto aufnehmen kannst.",
      photosPermission:
        "GymBro braucht Zugriff auf deine Fotos, damit du ein Profilbild und Trainingsfotos auswählen kannst.",
    });
  });

  it("AC-20 names the minimum age with the new name", () => {
    expect(i18n.t("fieldErrors.birthDate.UNDERAGE")).toBe(
      "GymBro ist erst ab 18 Jahren.",
    );
    expect(i18n.t("account.signUp.birthDateHint")).toBe("GymBro ist ab 18.");
  });

  it("AC-21 is GymBro in the system and in the app", () => {
    expect(expo.name).toBe("GymBro");
    expect(i18n.t("common.appName")).toBe("GymBro");
  });
});
