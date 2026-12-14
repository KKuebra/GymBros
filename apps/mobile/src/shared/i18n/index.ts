// i18n for the app: German only, every user-visible string comes from a key
// (docs/architecture.md §6). Importing this module initialises i18next once.
import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import de from "./locales/de.json";

export const APP_LANGUAGE = "de";

// initAsync: false initialises synchronously, so the first render has the texts.
void i18next.use(initReactI18next).init({
  lng: APP_LANGUAGE,
  fallbackLng: APP_LANGUAGE,
  supportedLngs: [APP_LANGUAGE],
  resources: { [APP_LANGUAGE]: { translation: de } },
  interpolation: { escapeValue: false },
  initAsync: false,
});

export const i18n = i18next;
