import { API_VERSION_PREFIX } from "@gymbro/shared";

export type ApiConfig = {
  /** Base URL of the API including the version prefix, e.g. https://api.example.com/v1. */
  readonly apiUrl: string;
};

// The message never contains the rejected value (spec FR-7).
const INVALID_BASE_URL_MESSAGE =
  "EXPO_PUBLIC_API_BASE_URL must be an absolute https URL (http only in development).";

// Scheme, host and an optional path; no whitespace, credentials, query or fragment.
// React Native's URL class does not validate its input, so the check is explicit.
const BASE_URL_PATTERN = /^(https?):\/\/[^\s/?#@]+(\/[^\s?#]*)?$/i;

function isAllowedScheme(scheme: string, isDev: boolean): boolean {
  return scheme === "https" || (isDev && scheme === "http");
}

/**
 * Builds the API URL from the raw base URL. Throws when the base URL is missing,
 * malformed or uses a scheme other than https (http is allowed in development).
 */
export function buildApiUrl(
  rawBaseUrl: string | undefined,
  isDev: boolean,
): string {
  const baseUrl = rawBaseUrl?.trim() ?? "";
  const scheme = BASE_URL_PATTERN.exec(baseUrl)?.[1]?.toLowerCase();
  if (scheme === undefined || !isAllowedScheme(scheme, isDev)) {
    throw new Error(INVALID_BASE_URL_MESSAGE);
  }
  return `${baseUrl.replace(/\/+$/, "")}${API_VERSION_PREFIX}`;
}

/** The only reader of process.env in the app (spec FR-5). */
export function readApiConfig(): ApiConfig {
  // Dot notation on purpose: Expo inlines EXPO_PUBLIC_* only in this form.
  return {
    apiUrl: buildApiUrl(process.env.EXPO_PUBLIC_API_BASE_URL, __DEV__),
  };
}
