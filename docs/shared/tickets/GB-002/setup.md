# GB-002 setup: installed mobile dependencies

Installed once by a developer outside clan (decision by Kübra, 2026-12-11). Basis for the AC-20 allowlist.
Verified with `npm ci` at the repo root.

| Package | Declared | Installed | Basis |
|---|---|---|---|
| expo | ^58.1.2 | 58.1.2 | stack ADR |
| expo-router | ~58.0.35 | 58.0.35 | stack ADR |
| react-native-safe-area-context | ~5.11.1 | 5.11.1 | stack ADR |
| i18next | ^27.2.12 | 27.2.12 | stack ADR |
| react-i18next | ^18.0.3 | 18.0.3 | stack ADR |
| react | 19.3.0 | 19.3.0 | React Native with Expo (stack ADR) |
| react-native | 0.88.2 | 0.88.2 | React Native with Expo (stack ADR) |
| expo-constants | ~58.0.16 | 58.0.16 | peer of expo-router (plan, risks) |
| expo-linking | ~58.0.17 | 58.0.17 | peer of expo-router (plan, risks) |
| react-native-screens | ~4.31.0 | 4.31.0 | peer of expo-router (plan, risks) |
| jest-expo (dev) | ^58.0.16 | 58.0.16 | stack ADR |
| @testing-library/react-native (dev) | ^14.1.1 | 14.1.1 | stack ADR |
| @types/react (dev) | ^19.3.3 | 19.3.3 | typings for react; ADR addendum due in review (plan) |
| eslint-plugin-react-hooks (dev) | ^7.1.1 | 7.1.1 | "ESLint + react-hooks" team setup (plan) |

Root ESLint: 10.16.0 (unchanged). No root package names added.
