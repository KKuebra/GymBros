import { randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { TokenPair } from "@gymbro/shared";
import {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from "../../common/auth/access-token.verifier";
import { Clock } from "../../common/time/clock";
import { AuthRepository } from "./auth.repository";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  generateRefreshToken,
  hashRefreshToken,
  REFRESH_TOKEN_TTL_MS,
} from "./domain/tokens";

const MS_PER_SECOND = 1000;

/** Creates sessions: a signed access token plus a stored, rotating refresh token. */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly repository: AuthRepository,
    private readonly clock: Clock,
  ) {}

  /** Starts a new session (new refresh-token family). */
  startSession(userId: string): Promise<TokenPair> {
    return this.issue(userId, randomUUID());
  }

  /** Issues the next token pair of an existing session. */
  continueSession(userId: string, familyId: string): Promise<TokenPair> {
    return this.issue(userId, familyId);
  }

  private async issue(userId: string, familyId: string): Promise<TokenPair> {
    const now = this.clock.now();
    const accessExpiry = new Date(
      now.getTime() + ACCESS_TOKEN_TTL_SECONDS * MS_PER_SECOND,
    );
    const refreshExpiry = new Date(now.getTime() + REFRESH_TOKEN_TTL_MS);
    const refreshToken = generateRefreshToken();
    await this.repository.insertRefreshToken({
      userId,
      familyId,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: refreshExpiry,
    });
    const accessToken = await this.jwt.signAsync(
      { sub: userId, sid: familyId },
      {
        algorithm: "HS256",
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      },
    );
    return {
      accessToken,
      accessTokenExpiresAt: accessExpiry.toISOString(),
      refreshToken,
      refreshTokenExpiresAt: refreshExpiry.toISOString(),
    };
  }
}
