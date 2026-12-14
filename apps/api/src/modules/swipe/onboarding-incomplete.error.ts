import { ForbiddenError } from "../../common/problem/domain-error";

export class OnboardingIncompleteError extends ForbiddenError {
  constructor() {
    super("ONBOARDING_INCOMPLETE", "Finish gym, level form and profile first.");
  }
}
