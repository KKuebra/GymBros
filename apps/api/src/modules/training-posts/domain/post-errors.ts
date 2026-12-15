import { POST_REQUIRED_CODE } from "@gymbro/shared";
import { ForbiddenError } from "../../../common/problem/domain-error";

/** The feed stays locked until the viewer has posted a photo today. */
export class PostRequiredError extends ForbiddenError {
  constructor() {
    super(
      POST_REQUIRED_CODE,
      "Post your own training photo today to see the others.",
    );
  }
}

export class PostingOnboardingIncompleteError extends ForbiddenError {
  constructor() {
    super("ONBOARDING_INCOMPLETE", "Finish gym, level form and profile first.");
  }
}
