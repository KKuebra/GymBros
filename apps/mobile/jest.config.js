// Jest for the Expo app: jest-expo preset (babel-preset-expo, React Native mocks).
// The API base URL is set in the Jest parent process before any transform, so the
// value is present whether babel inlines EXPO_PUBLIC_* at transform time or the
// code reads it at run time. A real environment value wins.
process.env.EXPO_PUBLIC_API_BASE_URL ??= "https://api.example.com";

module.exports = {
  preset: "jest-expo",
  roots: ["<rootDir>/src", "<rootDir>/test"],
  moduleNameMapper: {
    // The monorepo installs a second React at the root; hooks only work when the
    // renderer and the components share the app's copy.
    "^react$": "<rootDir>/node_modules/react",
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@assets/(.*)$": "<rootDir>/assets/$1",
    // Test-only helpers in test/ (a relative import from a feature breaks the
    // feature boundary rule).
    "^@test/(.*)$": "<rootDir>/test/$1",
  },
};
