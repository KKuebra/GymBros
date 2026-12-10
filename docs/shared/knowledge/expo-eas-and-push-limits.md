# Expo EAS free plan and push requirements

> Knowledge entry. Checked against the official Expo documentation on 2026-12-10 (Expo SDK 58 docs).

## Question
Do EAS Build and EAS Submit on the free plan cover both stores, and what does Expo push need?

## Answer
- **EAS Free plan (0 USD):** up to 15 Android and 15 iOS builds per month, low-priority queue, 45 minute
  build timeout; "Submit to app stores" (Google Play and Apple App Store) is listed; updates for
  1,000 MAU. Source: [expo.dev/pricing](https://expo.dev/pricing). The docs page
  [billing plans](https://docs.expo.dev/billing/plans/) gives no numbers and does not mention Submit; the
  pricing page is the source for the figures.
- **EAS Submit, Google Play:** works for a first submission (creates the first release on the internal
  testing track); needs a Google service account key. Source: [Submit to Google Play](https://docs.expo.dev/submit/android/).
- **EAS Submit, Apple:** needs a paid Apple Developer account and `ios.bundleIdentifier`; a non-interactive
  run (CI) needs an App Store Connect API key. Source: [Submit to Apple](https://docs.expo.dev/submit/ios/).
- **Expo Push Service:** free ("There is no cost associated with sending notifications"), 600 notifications per
  second per project. Source: [push FAQ](https://docs.expo.dev/push-notifications/faq/).
- **Push prerequisites:** a development build is required (remote push is not available in Expo Go on
  Android from SDK 53); Android needs FCM credentials (Firebase Cloud Messaging); iOS needs a paid Apple
  Developer account to create credentials; simulators and emulators with Play services can receive push.
  Sources: [expo-notifications](https://docs.expo.dev/versions/latest/sdk/notifications/),
  [push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/).

Verdict: the free plan is enough for both stores at the start size. The limit to watch is the build
quota (15 per platform per month), not cost.

## Where it applies
- `docs/architecture.md` §5 and §9 (cost line, risks); roadmap track S, M2b.

## Source
- URLs above.

_Last confirmed: 2026-12-10 in architecture task "open architecture points"_
