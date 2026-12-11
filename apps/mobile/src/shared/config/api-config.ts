import { API_VERSION_PREFIX } from "@gymbro/shared";

export type ApiConfig = {
  /** Base URL of the API including the version prefix, e.g. https://api.example.com/v1. */
  readonly apiUrl: string;
};

// The message never contains the rejected value (spec FR-7).
const INVALID_BASE_URL_MESSAGE =
  "EXPO_PUBLIC_API_BASE_URL must be an absolute https URL (http only in development).";

// Scheme, host (name, IPv4 or bracketed IPv6), optional numeric port and optional
// path; no whitespace, credentials, query or fragment. React Native's URL class
// does not validate its input, so the check is explicit.
const BASE_URL_PATTERN =
  /^(https?):\/\/(?:[a-z0-9][a-z0-9._-]*|\[[0-9a-f:.]+\])(?::(\d{1,5}))?(\/[^\s?#]*)?$/i;

const MAX_PORT = 65535;

function isAllowedScheme(scheme: string, isDev: boolean): boolean {
  return scheme === "https" || (isDev && scheme === "http");
}

function isValidPort(port: string | undefined): boolean {
  if (port === undefined) return true;
  const value = Number(port);
  return value >= 1 && value <= MAX_PORT;
}

function isValidBaseUrl(baseUrl: string, isDev: boolean): boolean {
  const match = BASE_URL_PATTERN.exec(baseUrl);
  const scheme = match?.[1]?.toLowerCase();
  if (match === null || scheme === undefined) return false;
  return isAllowedScheme(scheme, isDev) && isValidPort(match[2]);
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
  if (!isValidBaseUrl(baseUrl, isDev)) {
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
