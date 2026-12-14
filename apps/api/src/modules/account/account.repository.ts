import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface StoredCode {
  readonly codeHash: string;
  readonly expiresAt: Date;
  readonly failedAttempts: number;
}

export const EMAIL_VERIFICATION = "email_verification";

/** Owns the `one_time_codes` table (one live code per user and purpose). */
@Injectable()
export class AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  async replaceCode(
    userId: string,
    codeHash: string,
    expiresAt: Date,
  ): Promise<void> {
    const data = { codeHash, expiresAt, failedAttempts: 0 };
    await this.prisma.oneTimeCode.upsert({
      where: { userId_purpose: { userId, purpose: EMAIL_VERIFICATION } },
      create: { userId, purpose: EMAIL_VERIFICATION, ...data },
      update: data,
    });
  }

  findCode(userId: string): Promise<StoredCode | null> {
    return this.prisma.oneTimeCode.findUnique({
      where: { userId_purpose: { userId, purpose: EMAIL_VERIFICATION } },
      select: { codeHash: true, expiresAt: true, failedAttempts: true },
    });
  }

  async recordFailedAttempt(userId: string): Promise<void> {
    await this.prisma.oneTimeCode.updateMany({
      where: { userId, purpose: EMAIL_VERIFICATION },
      data: { failedAttempts: { increment: 1 } },
    });
  }

  async deleteCode(userId: string): Promise<void> {
    await this.prisma.oneTimeCode.deleteMany({
      where: { userId, purpose: EMAIL_VERIFICATION },
    });
  }
}
