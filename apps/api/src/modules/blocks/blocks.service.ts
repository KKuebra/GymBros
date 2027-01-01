import { Injectable } from "@nestjs/common";
import { ValidationFailedError } from "../../common/problem/domain-error";
import { TransactionRunner } from "../../database/transaction";
import { BlockRecordsService } from "../safety/block-records.service";
import { PairContactService } from "./pair-contact.service";

/** Blocking and unblocking another person. */
@Injectable()
export class BlocksService {
  constructor(
    private readonly records: BlockRecordsService,
    private readonly contact: PairContactService,
    private readonly transactions: TransactionRunner,
  ) {}

  /** Stores the block and erases the contact of the two, all or nothing. Idempotent. */
  async block(blockerId: string, userId: string): Promise<void> {
    const blockedId = userId.toLowerCase();
    if (blockedId === blockerId) {
      throw new ValidationFailedError([
        { field: "userId", code: "CANNOT_BLOCK_SELF" },
      ]);
    }
    await this.transactions.run(async (tx) => {
      await this.records.add(blockerId, blockedId, tx);
      await this.contact.erase(blockerId, blockedId, tx);
    });
  }

  /** Removes the caller's own block only; the chat does not come back. */
  unblock(blockerId: string, userId: string): Promise<void> {
    return this.records.remove(blockerId, userId.toLowerCase());
  }
}
