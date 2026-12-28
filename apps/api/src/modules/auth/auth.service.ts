import { Injectable } from "@nestjs/common";
import type { TokenPair } from "@gymbro/shared";
import {
  DomainError,
  ForbiddenError,
  UnauthenticatedError,
} from "../../common/problem/domain-error";
import { Clock } from "../../common/time/clock";
import { AuthRepository } from "./auth.repository";
import { hashPassword, verifyPassword } from "./domain/password-hasher";
import { hashRefreshToken } from "./domain/tokens";
import { TokenService } from "./token.service";

export type RegistrationOutcome =
  | { readonly kind: "created"; readonly userId: string }
  | { readonly kind: "replaced"; readonly userId: string }
  | { readonly kind: "already-verified" };

export interface RegistrationInput {
  readonly email: string;
  readonly password: string;
  readonly termsVersion: string;
}

export interface KnownAccount {
  readonly userId: string;
  readonly isVerified: boolean;
}

/** Hash of a random password: sign-in for an unknown email does the same work. */
let dummyHash: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("not-a-real-password-for-timing");
  return dummyHash;
}

class InvalidCredentialsError extends DomainError {
  constructor() {
    super(401, "INVALID_CREDENTIALS", "Email or password is wrong.");
  }
}

class RefreshTokenInvalidError extends UnauthenticatedError {
  constructor() {
    super("REFRESH_TOKEN_INVALID", "The refresh token is not valid.");
  }
}

/** Credentials and sessions. The only service that touches users and refresh tokens. */
@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  async signIn(email: string, password: string): Promise<TokenPair> {
    const user = await this.repository.findUserByEmail(email);
    const passwordHash = user?.passwordHash ?? (await getDummyHash());
    const passwordMatches = await verifyPassword(password, passwordHash);
    if (!user || !passwordMatches) throw new InvalidCredentialsError();
    if (!user.emailVerifiedAt) {
      throw new ForbiddenError(
        "EMAIL_NOT_VERIFIED",
        "Verify your email first.",
      );
    }
    return this.tokens.startSession(user.id);
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    const now = this.clock.now();
    const stored = await this.repository.findRefreshToken(
      hashRefreshToken(refreshToken),
    );
    if (!stored || stored.revokedAt || stored.expiresAt <= now) {
      throw new RefreshTokenInvalidError();
    }
    const claimed =
      !stored.usedAt &&
      (await this.repository.markRefreshTokenUsed(stored.id, now));
    if (!claimed) {
      // A used token is presented again: someone holds a copy, end the session.
      await this.repository.revokeFamily(stored.familyId, now);
      throw new RefreshTokenInvalidError();
    }
    return this.tokens.continueSession(stored.userId, stored.familyId);
  }

  async signOut(sessionId: string): Promise<void> {
    await this.repository.revokeFamily(sessionId, this.clock.now());
  }

  /** Whether the session is alive; backs the guard's per-request check. */
  isSessionActive(userId: string, sessionId: string): Promise<boolean> {
    return this.repository.isFamilyActive(userId, sessionId, this.clock.now());
  }

  /**
   * Creates an unverified user, or replaces the password and terms record of
   * an existing unverified one (only the mailbox owner can verify it).
   */
  async registerUnverified(
    input: RegistrationInput,
  ): Promise<RegistrationOutcome> {
    const passwordHash = await hashPassword(input.password);
    const user = {
      email: input.email,
      passwordHash,
      termsVersion: input.termsVersion,
      now: this.clock.now(),
    };
    const existing = await this.repository.findUserByEmail(input.email);
    if (existing?.emailVerifiedAt) return { kind: "already-verified" };
    if (existing) {
      await this.repository.replaceUnverifiedUser(existing.id, user);
      return { kind: "replaced", userId: existing.id };
    }
    return { kind: "created", userId: await this.repository.createUser(user) };
  }

  async findAccount(email: string): Promise<KnownAccount | undefined> {
    const user = await this.repository.findUserByEmail(email);
    if (!user) return undefined;
    return { userId: user.id, isVerified: user.emailVerifiedAt !== null };
  }

  markEmailVerified(userId: string): Promise<void> {
    return this.repository.markEmailVerified(userId, this.clock.now());
  }

  /** Stored terms version of the user, `null` when the user does not exist. */
  getTermsVersion(userId: string): Promise<string | null> {
    return this.repository.findTermsVersion(userId);
  }

  /** Records the accepted terms version now; `false` when it was already stored. */
  recordTermsAcceptance(userId: string, version: string): Promise<boolean> {
    return this.repository.recordTermsAcceptance(
      userId,
      version,
      this.clock.now(),
    );
  }

  startSession(userId: string): Promise<TokenPair> {
    return this.tokens.startSession(userId);
  }
}
