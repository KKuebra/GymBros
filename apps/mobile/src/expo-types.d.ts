// Committed replacement for the generated (gitignored) expo-env.d.ts, so that
// `tsc` works on a clean checkout.
/// <reference types="expo/types" />

// Metro resolves image imports to an asset id; React Native's ImageSourcePropType accepts it.
declare module "*.jpeg" {
  const source: number;
  export default source;
}
