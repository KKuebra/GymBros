import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { AuthenticatedUser } from "./authenticated-user";

export const TOKEN_ISSUER = "gymbros-api";
export const TOKEN_AUDIENCE = "gymbros-app";

interface AccessTokenClaims {
  readonly sub?: unknown;
  readonly sid?: unknown;
}

/** Verifies signature, issuer, audience and expiry of an access token. */
@Injectable()
export class AccessTokenVerifier {
  constructor(private readonly jwt: JwtService) {}

  /** Returns the caller, or `undefined` for any invalid token. */
  async verify(token: string): Promise<AuthenticatedUser | undefined> {
    try {
      const claims = await this.jwt.verifyAsync<AccessTokenClaims>(token, {
        algorithms: ["HS256"],
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      });
      if (typeof claims.sub !== "string" || typeof claims.sid !== "string") {
        return undefined;
      }
      return { userId: claims.sub, sessionId: claims.sid };
    } catch {
      // Expired, malformed or forged: all answered the same way (401).
      return undefined;
    }
  }
}
