import { Injectable } from "@nestjs/common";
import type {
  AcceptedResponse,
  SignUpRequest,
  TokenPair,
  VerifyEmailRequest,
} from "@gymbro/shared";
import { AuthService } from "../auth/auth.service";
import { SignUpPolicy } from "./sign-up-policy";
import { CodeInvalidError, VerificationService } from "./verification.service";

const ACCEPTED: AcceptedResponse = { status: "accepted" };

/** Sign-up and email verification. */
@Injectable()
export class AccountService {
  constructor(
    private readonly auth: AuthService,
    private readonly verification: VerificationService,
    private readonly policy: SignUpPolicy,
  ) {}

  /**
   * Same answer for new, replaced and already-registered emails (no enumeration).
   * Mails use the account's locale after registration: the request's for new and
   * replaced accounts, the stored one for verified accounts.
   */
  async signUp(request: SignUpRequest): Promise<AcceptedResponse> {
    this.policy.assertAllowed(request);
    const outcome = await this.auth.registerUnverified({
      email: request.email,
      password: request.password,
      termsVersion: request.acceptedTermsVersion,
      locale: request.locale,
    });
    if (outcome.kind === "already-verified") {
      this.verification.sendAlreadyRegisteredNotice(
        request.email,
        outcome.locale,
      );
    } else {
      await this.verification.issueAndSend({
        userId: outcome.userId,
        email: request.email,
        locale: outcome.locale,
      });
    }
    return ACCEPTED;
  }

  async resendCode(email: string): Promise<AcceptedResponse> {
    const account = await this.auth.findAccount(email);
    if (account && !account.isVerified) {
      await this.verification.issueAndSend({
        userId: account.userId,
        email,
        locale: account.locale,
      });
    }
    return ACCEPTED;
  }

  async verifyEmail(request: VerifyEmailRequest): Promise<TokenPair> {
    const account = await this.auth.findAccount(request.email);
    if (!account || account.isVerified) throw new CodeInvalidError();
    await this.verification.consume(account.userId, request.code);
    await this.auth.markEmailVerified(account.userId);
    return this.auth.startSession(account.userId);
  }
}
