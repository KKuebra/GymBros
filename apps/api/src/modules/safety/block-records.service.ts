import { Injectable } from "@nestjs/common";
import { NotFoundError } from "../../common/problem/domain-error";
import { Clock } from "../../common/time/clock";
import type { Transaction } from "../../database/transaction";
import { BlocksRepository } from "./blocks.repository";
import type { BlockPageQuery, BlockRow } from "./blocks.repository";

/** Block rows only; ending the contact of the two people is up to the caller (`blocks`). */
@Injectable()
export class BlockRecordsService {
  constructor(
    private readonly repository: BlocksRepository,
    private readonly clock: Clock,
  ) {}

  /** Idempotent: an existing block keeps its time. `404` for an unknown user. */
  async add(
    blockerId: string,
    blockedId: string,
    tx?: Transaction,
  ): Promise<void> {
    // The clock has millisecond precision, like the page cursor built from this value.
    const block = { blockerId, blockedId, createdAt: this.clock.now() };
    const usersExist = await this.repository.insertIfMissing(block, tx);
    if (!usersExist) throw new NotFoundError();
  }

  /** Removes the blocker's own row only; nothing happens when there is none. */
  remove(blockerId: string, blockedId: string): Promise<void> {
    return this.repository.delete(blockerId, blockedId);
  }

  listPage(blockerId: string, query: BlockPageQuery): Promise<BlockRow[]> {
    return this.repository.listPage(blockerId, query);
  }
}
