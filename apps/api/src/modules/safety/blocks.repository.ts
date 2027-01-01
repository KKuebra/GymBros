import { Injectable } from "@nestjs/common";
import { Prisma } from "../../database/generated/prisma/client";
import { PrismaService } from "../../database/prisma.service";
import type { Transaction } from "../../database/transaction";

const FOREIGN_KEY_VIOLATION = "P2003";

export interface BlockRow {
  readonly blockedId: string;
  readonly createdAt: Date;
}

export interface NewBlock extends BlockRow {
  readonly blockerId: string;
}

export interface BlockPageQuery {
  readonly limit: number;
  /** Last row of the previous page. */
  readonly after?: BlockRow | undefined;
}

/** Owns the `blocks` table. */
@Injectable()
export class BlocksRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Keeps an existing row unchanged; `false` when one of the users does not exist. */
  async insertIfMissing(block: NewBlock, tx?: Transaction): Promise<boolean> {
    const client: Transaction = tx ?? this.prisma;
    try {
      await client.block.createMany({ data: [block], skipDuplicates: true });
      return true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === FOREIGN_KEY_VIOLATION
      ) {
        return false;
      }
      throw error;
    }
  }

  async delete(blockerId: string, blockedId: string): Promise<void> {
    await this.prisma.block.deleteMany({ where: { blockerId, blockedId } });
  }

  /** Newest first, ties by `blockedId`; keyset strictly after `after`. */
  listPage(blockerId: string, query: BlockPageQuery): Promise<BlockRow[]> {
    const { limit, after } = query;
    return this.prisma.block.findMany({
      where: {
        blockerId,
        ...(after
          ? {
              OR: [
                { createdAt: { lt: after.createdAt } },
                {
                  createdAt: after.createdAt,
                  blockedId: { gt: after.blockedId },
                },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: "desc" }, { blockedId: "asc" }],
      take: limit,
      select: { blockedId: true, createdAt: true },
    });
  }
}
