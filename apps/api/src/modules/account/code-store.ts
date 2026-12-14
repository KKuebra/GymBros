import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Clock } from "../../common/time/clock";
import type { EnvironmentVariables } from "../../config/environment";
import { AccountRepository } from "./account.repository";
import {
  CODE_TTL_MS,
  MAX_FAILED_ATTEMPTS,
  codeMatches,
  generateCode,
  hashCode,
} from "./domain/one-time-code";

/** Stores one-time codes as HMACs and checks them (expiry, attempts, match). */
@Injectable()
export class CodeStore {
  private readonly secret: string;

  constructor(
    config: ConfigService<EnvironmentVariables, true>,
    private readonly repository: AccountRepository,
    private readonly clock: Clock,
  ) {
    this.secret = config.get("CODE_HMAC_SECRET", { infer: true });
  }

  /** Stores a fresh code (replacing the old one) and returns it for mailing. */
  async issue(userId: string): Promise<string> {
    const code = generateCode();
    const expiresAt = new Date(this.clock.now().getTime() + CODE_TTL_MS);
    await this.repository.replaceCode(
      userId,
      hashCode(code, this.secret),
      expiresAt,
    );
    return code;
  }

  /**
   * Accepts the code once. Returns `false` for wrong, expired, locked or
   * missing codes; a wrong code counts as a failed attempt (5 lock it).
   */
  async consume(userId: string, code: string): Promise<boolean> {
    const stored = await this.repository.findCode(userId);
    const usable =
      stored !== null &&
      stored.expiresAt > this.clock.now() &&
      stored.failedAttempts < MAX_FAILED_ATTEMPTS;
    if (!usable) return false;
    if (!codeMatches(code, stored.codeHash, this.secret)) {
      await this.repository.recordFailedAttempt(userId);
      return false;
    }
    await this.repository.deleteCode(userId);
    return true;
  }
}
