import { apiRequest } from "@/shared/api";
import type { TokenPair } from "@/shared/api";

export type OnboardingStep = "gym" | "levels" | "profile" | null;
export type MeResponse = {
  readonly userId: string;
  readonly nextOnboardingStep: OnboardingStep;
};

export type SignUpInput = {
  readonly email: string;
  readonly password: string;
  readonly birthDate: string;
  readonly acceptedTermsVersion: string;
};

export function signUp(input: SignUpInput): Promise<unknown> {
  return apiRequest("/accounts", { method: "POST", auth: false, body: input });
}

export function verifyEmail(email: string, code: string): Promise<TokenPair> {
  return apiRequest("/accounts/email-verification", {
    method: "POST",
    auth: false,
    body: { email, code },
  });
}

export function resendCode(email: string): Promise<unknown> {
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
