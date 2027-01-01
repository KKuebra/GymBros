import { Injectable } from "@nestjs/common";
import type { AppLocale } from "@gymbro/shared";
import { toAppLocale } from "../../common/locale/app-locale";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";

const UNIQUE_VIOLATION = "P2002";

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === UNIQUE_VIOLATION
  );
}

export interface UserCredentials {
  readonly id: string;
  readonly passwordHash: string;
  readonly emailVerifiedAt: Date | null;
  readonly locale: AppLocale;
}

export interface StoredRefreshToken {
  readonly id: string;
  readonly userId: string;
  readonly familyId: string;
  readonly expiresAt: Date;
  readonly usedAt: Date | null;
  readonly revokedAt: Date | null;
}

export interface NewUser {
  readonly email: string;
  readonly passwordHash: string;
  readonly termsVersion: string;
  readonly locale: AppLocale;
  readonly now: Date;
}

export interface NewRefreshToken {
  readonly userId: string;
  readonly familyId: string;
  readonly tokenHash: string;
  readonly expiresAt: Date;
}

/** Owns the `users` and `refresh_tokens` tables. */
@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findUserByEmail(email: string): Promise<UserCredentials | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        passwordHash: true,
        emailVerifiedAt: true,
        locale: true,
      },
    });
    return user && { ...user, locale: toAppLocale(user.locale) };
  }

  /** Returns the new id, or `undefined` when the email exists (parallel sign-up). */
  async createUser(user: NewUser): Promise<string | undefined> {
    try {
      const created = await this.prisma.user.create({
        data: {
          email: user.email,
          passwordHash: user.passwordHash,
          termsVersion: user.termsVersion,
          termsAcceptedAt: user.now,
          ageConfirmedAt: user.now,
          locale: user.locale,
        },
        select: { id: true },
      });
      return created.id;
    } catch (error) {
      if (isUniqueViolation(error)) return undefined;
      throw error;
    }
  }

  async replaceUnverifiedUser(userId: string, user: NewUser): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: user.passwordHash,
        termsVersion: user.termsVersion,
        termsAcceptedAt: user.now,
        ageConfirmedAt: user.now,
        locale: user.locale,
      },
    });
  }

  async markEmailVerified(userId: string, now: Date): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: now },
    });
  }

  async findPasswordHash(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    return user?.passwordHash ?? null;
  }

  async findTermsVersion(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { termsVersion: true },
    });
    return user?.termsVersion ?? null;
  }

  /**
   * Stores the accepted version and time in one statement; `false` when the
   * row already holds `version` (the time then stays, also under concurrency).
   */
  async recordTermsAcceptance(
    userId: string,
    version: string,
    now: Date,
  ): Promise<boolean> {
    const result = await this.prisma.user.updateMany({
      where: { id: userId, termsVersion: { not: version } },
      data: { termsVersion: version, termsAcceptedAt: now },
    });
    return result.count === 1;
  }

  async insertRefreshToken(token: NewRefreshToken): Promise<void> {
    await this.prisma.refreshToken.create({ data: token });
  }

  findRefreshToken(tokenHash: string): Promise<StoredRefreshToken | null> {
    return this.prisma.refreshToken.findUnique({ where: { tokenHash } });
  }

  /** Marks the token used; `false` when another request used it first. */
  async markRefreshTokenUsed(id: string, now: Date): Promise<boolean> {
    const result = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: now },
    });
    return result.count === 1;
  }

  async revokeFamily(familyId: string, now: Date): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  async isFamilyActive(
    userId: string,
    familyId: string,
    now: Date,
  ): Promise<boolean> {
    const count = await this.prisma.refreshToken.count({
      where: { userId, familyId, revokedAt: null, expiresAt: { gt: now } },
    });
    return count > 0;
  }
}
