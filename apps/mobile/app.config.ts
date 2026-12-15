import type { ConfigContext, ExpoConfig } from "expo/config";

// PLACEHOLDER: the one place for the app identifier of both stores. Replace it
// before the first EAS build. It cannot be changed after the first upload to
// App Store Connect or Google Play. Lowercase letters, digits and dots only, so
// that it is valid on both platforms.
const APP_IDENTIFIER = "de.replacewithname.gymbros";

/** Adds the store identifiers to the static config in app.json. */
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? "GymBros",
  slug: config.slug ?? "gymbro",
  ios: { ...config.ios, bundleIdentifier: APP_IDENTIFIER },
  android: { ...config.android, package: APP_IDENTIFIER },
});
