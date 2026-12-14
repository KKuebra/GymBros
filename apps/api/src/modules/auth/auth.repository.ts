import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface UserCredentials {
  readonly id: string;
  readonly passwordHash: string;
  readonly emailVerifiedAt: Date | null;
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

  findUserByEmail(email: string): Promise<UserCredentials | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, emailVerifiedAt: true },
    });
  }

  async createUser(user: NewUser): Promise<string> {
    const created = await this.prisma.user.create({
      data: {
        email: user.email,
        passwordHash: user.passwordHash,
        termsVersion: user.termsVersion,
        termsAcceptedAt: user.now,
        ageConfirmedAt: user.now,
      },
      select: { id: true },
    });
    return created.id;
  }

  async replaceUnverifiedUser(userId: string, user: NewUser): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: user.passwordHash,
        termsVersion: user.termsVersion,
        termsAcceptedAt: user.now,
        ageConfirmedAt: user.now,
      },
    });
  }

  async markEmailVerified(userId: string, now: Date): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: now },
    });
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
