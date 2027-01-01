import type {
  AcceptedResponse,
  MeResponse,
  SignUpRequest,
} from "@gymbro/shared";
import { apiRequest } from "@/shared/api";
import type { TokenPair } from "@/shared/api";

export type { MeResponse, OnboardingStep } from "@gymbro/shared";

export function signUp(input: SignUpRequest): Promise<AcceptedResponse> {
  return apiRequest("/accounts", { method: "POST", auth: false, body: input });
}

export function verifyEmail(email: string, code: string): Promise<TokenPair> {
  return apiRequest("/accounts/email-verification", {
    method: "POST",
    auth: false,
    body: { email, code },
  });
}

export function resendCode(email: string): Promise<AcceptedResponse> {
  return apiRequest("/accounts/email-verification/code", {
    method: "POST",
    auth: false,
    body: { email },
  });
}

export function signIn(email: string, password: string): Promise<TokenPair> {
  return apiRequest("/auth/sessions", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
}

export function refreshSession(refreshToken: string): Promise<TokenPair> {
  return apiRequest("/auth/sessions/refresh", {
    method: "POST",
    auth: false,
    body: { refreshToken },
  });
}

export function signOutRemote(): Promise<void> {
  return apiRequest("/auth/sessions/current", { method: "DELETE" });
}

export function fetchMe(): Promise<MeResponse> {
  return apiRequest("/me");
}
