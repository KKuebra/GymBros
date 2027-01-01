import { Injectable, Logger } from "@nestjs/common";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import {
  UnauthenticatedError,
  ValidationFailedError,
} from "../../common/problem/domain-error";
import { AuthService } from "../auth/auth.service";
import {
  checkAcceptedVersion,
  isTermsAcceptanceRequired,
} from "./domain/terms-rules";

/** Whether the caller must (re-)accept the terms, and recording the acceptance. */
@Injectable()
export class TermsService {
  private readonly logger = new Logger(TermsService.name);

  constructor(private readonly auth: AuthService) {}

  async isAcceptanceRequired(userId: string): Promise<boolean> {
    const stored = await this.auth.getTermsVersion(userId);
    // Unreachable with a live session (sessions end with the user); answer as the guard would.
    if (stored === null) throw new UnauthenticatedError();
    return isTermsAcceptanceRequired(stored);
  }

  /** Idempotent: accepting the stored version again changes nothing. */
  async accept(userId: string, version: string): Promise<void> {
    const code = checkAcceptedVersion(version);
    if (code) throw new ValidationFailedError([{ field: "version", code }]);
    const changed = await this.auth.recordTermsAcceptance(
      userId,
      CURRENT_TERMS_VERSION,
    );
    // The version is no personal data; only the user id identifies the event.
    if (changed) this.logger.log(`terms_accepted userId=${userId}`);
  }
}
