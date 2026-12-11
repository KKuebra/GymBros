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
// does not validate its input, so the check is explicit. The host is checked
// further below against a strict subset of what the WHATWG parser accepts.
const BASE_URL_PATTERN =
  /^(https?):\/\/([a-z0-9][a-z0-9.-]*|\[[0-9a-f:.]+\])(?::(\d{1,5}))?(\/[^\s?#]*)?$/i;

const MAX_PORT = 65535;
const IPV4_PART_COUNT = 4;
const MAX_IPV4_PART = 255;
const IPV6_GROUP_COUNT = 8;
// An IPv4 tail ("::ffff:192.0.2.1") takes the place of two IPv6 groups.
const IPV4_TAIL_GROUPS = 2;
const IPV6_GROUP_PATTERN = /^[0-9a-f]{1,4}$/i;
// A last label that is a decimal or hex number makes WHATWG read the host as IPv4.
const NUMBER_LABEL_PATTERN = /^(\d+|0x[0-9a-f]*)$/i;
// Punycode (IDNA) labels are not validated here, so they are not accepted.
const PUNYCODE_LABEL_PREFIX = "xn--";
// No leading zeros: WHATWG reads "010" as octal, a reading we do not support.
const IPV4_PART_PATTERN = /^(0|[1-9]\d{0,2})$/;

function isAllowedScheme(scheme: string, isDev: boolean): boolean {
  return scheme === "https" || (isDev && scheme === "http");
}

function isValidPort(port: string | undefined): boolean {
  if (port === undefined) return true;
  const value = Number(port);
  // FR-7.3: decimal 1–65535.
  return value >= 1 && value <= MAX_PORT;
}

function isValidIpv4Part(part: string): boolean {
  return IPV4_PART_PATTERN.test(part) && Number(part) <= MAX_IPV4_PART;
}

function isValidIpv4(address: string): boolean {
  const parts = address.split(".");
  return parts.length === IPV4_PART_COUNT && parts.every(isValidIpv4Part);
}

function isIpv6Group(group: string): boolean {
  return IPV6_GROUP_PATTERN.test(group);
}

/** Number of IPv6 groups on one side of "::", or undefined when malformed. */
function countIpv6Groups(
  part: string,
  allowIpv4Tail: boolean,
): number | undefined {
  if (part === "") return 0;
  const groups = part.split(":");
  const last = groups.at(-1) ?? "";
  const hasIpv4Tail = allowIpv4Tail && last.includes(".");
  if (hasIpv4Tail && !isValidIpv4(last)) return undefined;
  const hexGroups = hasIpv4Tail ? groups.slice(0, -1) : groups;
  if (!hexGroups.every(isIpv6Group)) return undefined;
  return hexGroups.length + (hasIpv4Tail ? IPV4_TAIL_GROUPS : 0);
}

function isValidIpv6(address: string): boolean {
  const halves = address.split("::");
  if (halves.length === 1) {
    return countIpv6Groups(address, true) === IPV6_GROUP_COUNT;
  }
  if (halves.length !== 2) return false;
  const head = countIpv6Groups(halves[0] ?? "", false);
  const tail = countIpv6Groups(halves[1] ?? "", true);
  if (head === undefined || tail === undefined) return false;
  // "::" must stand for at least one group.
  return head + tail < IPV6_GROUP_COUNT;
}

function hasPunycodeLabel(labels: readonly string[]): boolean {
  return labels.some((label) =>
    label.toLowerCase().startsWith(PUNYCODE_LABEL_PREFIX),
  );
}

// A host name must not look like an IPv4 form unless it is a strict IPv4 address.
function isValidHost(host: string): boolean {
  if (host.startsWith("[")) return isValidIpv6(host.slice(1, -1));
  const name = host.replace(/\.$/, "");
  const labels = name.split(".");
  if (labels.includes("") || hasPunycodeLabel(labels)) return false;
  const lastLabel = labels.at(-1) ?? "";
  return !NUMBER_LABEL_PATTERN.test(lastLabel) || isValidIpv4(name);
}

function isValidBaseUrl(baseUrl: string, isDev: boolean): boolean {
  const match = BASE_URL_PATTERN.exec(baseUrl);
  const scheme = match?.[1]?.toLowerCase();
  const host = match?.[2];
  if (scheme === undefined || host === undefined) return false;
  return (
    isAllowedScheme(scheme, isDev) &&
    isValidHost(host) &&
    isValidPort(match?.[3])
  );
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
