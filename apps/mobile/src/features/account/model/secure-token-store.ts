import * as SecureStore from "expo-secure-store";
import type { TokenPair } from "@/shared/api";
import type { TokenStore } from "./token-session";

const STORAGE_KEY = "gymbro.session";

function isTokenPair(value: unknown): value is TokenPair {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record["accessToken"] === "string" &&
    typeof record["refreshToken"] === "string"
  );
}

/** Tokens live in the platform keystore, never in AsyncStorage (security skill). */
export const secureTokenStore: TokenStore = {
  async load() {
    const raw = await SecureStore.getItemAsync(STORAGE_KEY);
    if (raw === null) return undefined;
    const parsed: unknown = JSON.parse(raw);
    return isTokenPair(parsed) ? parsed : undefined;
  },
  async save(tokens) {
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(tokens));
  },
  async clear() {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
  },
};
