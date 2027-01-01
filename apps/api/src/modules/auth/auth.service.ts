import { Injectable } from "@nestjs/common";
import type { AppLocale, TokenPair } from "@gymbro/shared";
import { DEFAULT_LOCALE } from "../../common/locale/app-locale";
import {
  DomainError,
  ForbiddenError,
  UnauthenticatedError,
} from "../../common/problem/domain-error";
import { Clock } from "../../common/time/clock";
import { AuthRepository } from "./auth.repository";
import type { NewUser, UserCredentials } from "./auth.repository";
import { hashPassword, verifyPassword } from "./domain/password-hasher";
import { hashRefreshToken } from "./domain/tokens";
import { TokenService } from "./token.service";

/**
 * `locale` is the locale stored on the account after the call: the request's
 * for created and replaced accounts, the unchanged stored one for verified ones.
 */
export type RegistrationOutcome =
  | {
      readonly kind: "created" | "replaced";
      readonly userId: string;
      readonly locale: AppLocale;
    }
  | { readonly kind: "already-verified"; readonly locale: AppLocale };

export interface RegistrationInput {
  readonly email: string;
  readonly password: string;
  readonly termsVersion: string;
  /** Missing means the default locale (`de`). */
  readonly locale?: AppLocale | undefined;
}

export interface KnownAccount {
  readonly userId: string;
  readonly isVerified: boolean;
  readonly locale: AppLocale;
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
   * Creates an unverified user, or replaces the password, terms record and
   * locale of an existing unverified one (only the mailbox owner can verify
   * it). A verified account is left unchanged.
   */
  async registerUnverified(
    input: RegistrationInput,
  ): Promise<RegistrationOutcome> {
    const user: NewUser = {
      email: input.email,
      passwordHash: await hashPassword(input.password),
      termsVersion: input.termsVersion,
      locale: input.locale ?? DEFAULT_LOCALE,
      now: this.clock.now(),
    };
    const existing = await this.repository.findUserByEmail(input.email);
    if (existing) return this.registerOverExisting(existing, user);
    const userId = await this.repository.createUser(user);
    if (userId) return { kind: "created", userId, locale: user.locale };
    // A parallel sign-up created the account first: continue as with an existing one.
    const winner = await this.repository.findUserByEmail(input.email);
    if (!winner) throw new Error("Account vanished during a parallel sign-up.");
    return this.registerOverExisting(winner, user);
  }

  private async registerOverExisting(
    existing: UserCredentials,
    user: NewUser,
  ): Promise<RegistrationOutcome> {
    if (existing.emailVerifiedAt) {
      return { kind: "already-verified", locale: existing.locale };
    }
    await this.repository.replaceUnverifiedUser(existing.id, user);
    return { kind: "replaced", userId: existing.id, locale: user.locale };
  }

  async findAccount(email: string): Promise<KnownAccount | undefined> {
    const user = await this.repository.findUserByEmail(email);
    if (!user) return undefined;
    return {
      userId: user.id,
      isVerified: user.emailVerifiedAt !== null,
      locale: user.locale,
    };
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

  /**
   * Checks the current password of a signed-in user, exactly as sign-in does;
   * `null` when the user does not exist.
   */
  async verifyUserPassword(
    userId: string,
    password: string,
  ): Promise<boolean | null> {
    const passwordHash = await this.repository.findPasswordHash(userId);
    if (passwordHash === null) return null;
    return verifyPassword(password, passwordHash);
  }

  startSession(userId: string): Promise<TokenPair> {
    return this.tokens.startSession(userId);
  }
}
