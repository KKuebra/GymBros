import type { ConfigContext, ExpoConfig } from "expo/config";

// The one place for the app identifier of both stores (decided 2026-12-23; Kübra
// can still veto it before the first EAS build). It cannot be changed after the
// first upload to App Store Connect or Google Play. Lowercase letters, digits
// and dots only, so that it is valid on both platforms.
const APP_IDENTIFIER = "de.korkmazapps.gymbro";

/** Adds the store identifiers to the static config in app.json. */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? "GymBro",
  slug: config.slug ?? "gymbro",
  ios: { ...config.ios, bundleIdentifier: APP_IDENTIFIER },
  android: { ...config.android, package: APP_IDENTIFIER },
});
