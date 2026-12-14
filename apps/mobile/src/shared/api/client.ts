import { API_VERSION_PREFIX } from "@gymbro/shared";
import { readApiConfig } from "@/shared/config";
import { ApiError, NETWORK_ERROR_CODE, toApiError } from "./api-error";
import { isTransportFailure, logRequestFailure } from "./request-failure";

/** The session owner (features/account) plugs in here; the client knows no storage. */
export type AuthHandler = {
  readonly getAccessToken: () => string | undefined;
  /** Returns a fresh access token, or undefined when the session is over. */
  readonly refresh: () => Promise<string | undefined>;
};

export type RequestOptions = {
  readonly method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  readonly body?: unknown;
  /** Public endpoints (sign-in, sign-up) skip the bearer token. */
  readonly auth?: boolean;
};

let authHandler: AuthHandler | undefined;

export function setAuthHandler(handler: AuthHandler | undefined): void {
  authHandler = handler;
}

/** Origin of the API (no /v1): media and socket paths are built from it. */
export function apiOrigin(): string {
  const { apiUrl } = readApiConfig();
  return apiUrl.slice(0, apiUrl.length - API_VERSION_PREFIX.length);
}

/** Source for expo-image: media is only served with the bearer token. */
export function mediaSource(path: string): {
  uri: string;
  headers: Record<string, string>;
} {
  const token = authHandler?.getAccessToken();
  return {
    uri: `${apiOrigin()}${path}`,
    headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
  };
}

function buildInit(
  options: RequestOptions,
  token: string | undefined,
): RequestInit {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token !== undefined) headers["Authorization"] = `Bearer ${token}`;
  const init: RequestInit = { method: options.method ?? "GET", headers };
  if (options.body instanceof FormData) {
    // No Content-Type: fetch sets the multipart boundary itself.
    init.body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  return init;
}

async function send(
  path: string,
  options: RequestOptions,
  token: string | undefined,
): Promise<Response> {
  try {
    return await fetch(
      `${readApiConfig().apiUrl}${path}`,
      buildInit(options, token),
    );
  } catch (error: unknown) {
    logRequestFailure(options.method ?? "GET", path, error);
    if (!isTransportFailure(error)) throw error;
    throw new ApiError({ status: 0, code: NETWORK_ERROR_CODE });
  }
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text === "") return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

async function sendWithRefresh(
  path: string,
  options: RequestOptions,
): Promise<Response> {
  const useAuth = options.auth !== false;
  const first = await send(
    path,
    options,
    useAuth ? authHandler?.getAccessToken() : undefined,
  );
  if (first.status !== 401 || !useAuth || authHandler === undefined) {
    return first;
  }
  const fresh = await authHandler.refresh();
  return fresh === undefined ? first : send(path, options, fresh);
}

/**
 * Calls `/v1<path>` and returns the parsed JSON (undefined for 204).
 * On 401 it refreshes the session once and retries.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await sendWithRefresh(path, options);
  const body = await readBody(response);
  if (!response.ok) throw toApiError(response.status, body);
  // The body is the contract type of the endpoint; no runtime schema in the prototype.
  return body as T;
}
