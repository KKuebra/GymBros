import { Injectable, Logger } from "@nestjs/common";
import { MediaService } from "../media/media.service";
import { AccountDeletionRepository } from "./account-deletion.repository";
import type { DeletionSummary } from "./account-deletion.repository";

/**
 * Immediate and final erasure of an account (GDPR Art. 17). The one
 * implementation behind `POST /v1/me/deletion` and `ops:delete-user`. Callers
 * authorise the deletion; `undefined` always means "no such user".
 */
@Injectable()
export class AccountDeletionService {
  private readonly logger = new Logger(AccountDeletionService.name);

  constructor(
    private readonly repository: AccountDeletionRepository,
    private readonly media: MediaService,
  ) {}

  findUserIdByEmail(email: string): Promise<string | undefined> {
    return this.repository.findUserIdByEmail(email);
  }

  /** What `deleteUser` would remove; changes nothing. */
  preview(userId: string): Promise<DeletionSummary | undefined> {
    return this.repository.summarize(userId);
  }

  async deleteUser(
    userId: string,
    correlationId?: string,
  ): Promise<DeletionSummary | undefined> {
    const summary = await this.repository.deleteUser(userId);
    if (!summary) return undefined;
    this.logger.log(
      `account_deleted userId=${userId} correlationId=${correlationId ?? "-"}`,
    );
    // Files last: an orphaned file is better than a row pointing at a missing one.
    await this.removeFiles(userId);
    return summary;
  }

  /** The account is already gone, so a failure is logged for manual removal, not thrown. */
  private async removeFiles(userId: string): Promise<void> {
    try {
      await this.media.removeAllOfUser(userId);
    } catch {
      // Without the error: its message contains file paths.
      this.logger.error(`media_cleanup_failed userId=${userId}`);
    }
  }
}
