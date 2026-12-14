# Run the prototype app (apps/mobile)

> Fast end-to-end prototype outside the clan pipeline (Kübra, 2026-12-14). The API contract is
> `docs/shared/prototype/api.md` (branch `feat/prototype-api`); this page covers the app only.

## Start

1. `npm install` and `npm run build:shared` in the repo root (the app imports `@gymbro/shared` from `dist/`).
2. Start the API (see the API's `run-locally.md`); it listens on port 3000.
3. Point the app at it: `cp apps/mobile/.env.example apps/mobile/.env` and set
   `EXPO_PUBLIC_API_BASE_URL` (no `/v1`, the app appends it). `http` is accepted in development only.

   | Where the app runs | `EXPO_PUBLIC_API_BASE_URL` |
   |---|---|
   | iOS Simulator | `http://localhost:3000` |
   | Android emulator | `http://10.0.2.2:3000` |
   | Phone with Expo Go (same Wi-Fi) | `http://<LAN IP of your Mac>:3000` |

4. `npm run start -w @gymbro/mobile` (or `npx expo start` in `apps/mobile`), then press `i` (iOS Simulator),
   `a` (Android emulator) or scan the QR code with Expo Go. After changing `.env` restart with `npx expo start -c`.

## Click-through

Register (birth date as `TT.MM.JJJJ`, 18+) -> verification code -> gym (+ Wellpass) -> fitness level -> profile
(name, photo optional) -> swipe (drag the card or use the buttons) -> match screen -> matches tab -> chat.
Demo users from the API seed are already verified: sign in directly.

The verification code is not mailed: open the newest file in `apps/api/.mail-outbox/` of the API worktree.

## Choices and limits

- **Chat is polled** (matches list, chat summary and open chat every 3 s) because the prototype API has no
  realtime. `socket.io-client` is approved in the stack ADR but not installed; add it with the API gateway.
- **Swipe:** drag gesture (`react-native-gesture-handler`, `react-native-reanimated`; `react-native-worklets` is
  the required peer of reanimated 4) plus like/skip buttons.
- **Tokens** live in `expo-secure-store` (access and refresh token as one entry); a 401 triggers one refresh and a retry.
- **Not built:** password reset/change, account deletion, deck filter, sign-out of other devices, partner-deleted
  state, photo posts, push. Accessibility work is out of scope for the prototype (project override).
- Contract types are a local copy in `apps/mobile/src/shared/api/contract.ts` and per-feature `api/` files; they move
  to `@gymbro/shared` when the API branch is merged.
