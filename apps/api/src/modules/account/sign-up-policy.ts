import { Injectable } from "@nestjs/common";
import type { SignUpRequest } from "@gymbro/shared";
import { ValidationFailedError } from "../../common/problem/domain-error";
import { Clock } from "../../common/time/clock";
import { berlinToday, checkSignUpRules } from "./domain/sign-up-rules";

/** Business rules of a sign-up that DTO validation cannot express: 18+ and terms. */
@Injectable()
export class SignUpPolicy {
  constructor(private readonly clock: Clock) {}

  assertAllowed(request: SignUpRequest): void {
    const errors = checkSignUpRules({
      birthDate: request.birthDate,
      acceptedTermsVersion: request.acceptedTermsVersion,
      today: berlinToday(this.clock.now()),
    });
    if (errors.length > 0) throw new ValidationFailedError(errors);
  }
}
