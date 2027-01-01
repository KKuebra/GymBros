import type { OnboardingStep } from "../api/account.api";

const ONBOARDING_ROUTES = {
  gym: "/onboarding/gym",
  levels: "/onboarding/levels",
  profile: "/onboarding/profile",
} as const;

export const HOME_ROUTE = "/swipe";

/** First open onboarding step, or the swipe tab when the user is complete. */
export function routeForStep(step: OnboardingStep | null): string {
  return step === null ? HOME_ROUTE : ONBOARDING_ROUTES[step];
}
