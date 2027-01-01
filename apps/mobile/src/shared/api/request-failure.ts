// expo/fetch (the global fetch in Expo apps) prefixes transport errors with this.
const EXPO_FETCH_FAILURE_PREFIX = "fetch failed";

/**
 * True when fetch failed on the way to the server (offline, timeout, refused). React
 * Native's fetch throws a TypeError, expo/fetch a FetchError with a fixed prefix. Anything
 * else (e.g. a body that cannot be serialised) is a bug and must not read as "offline".
 */
export function isTransportFailure(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  return (
    error instanceof Error &&
    error.message.startsWith(EXPO_FETCH_FAILURE_PREFIX)
  );
}

function describeError(error: unknown): string {
  return error instanceof Error
    ? `${error.name}: ${error.message}`
    : String(error);
}

/**
 * Development only: shows in Metro why a request never got a response. Logs method,
 * path and the error class and message, never headers, tokens or the body.
 */
export function logRequestFailure(
  method: string,
  path: string,
  error: unknown,
): void {
  if (!__DEV__) return;
  // eslint-disable-next-line no-console -- dev-only diagnostics; the app has no logger
  console.warn(
    `[api] ${method} ${path} failed before a response: ${describeError(error)}`,
  );
}
