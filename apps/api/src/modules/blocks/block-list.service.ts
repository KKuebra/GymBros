import { Injectable } from "@nestjs/common";
import type { BlockListResponse } from "@gymbro/shared";
import { decodeCursor, encodeCursor } from "../match-chat/domain/cursor";
import { ProfileService } from "../profile/profile.service";
import { BlockRecordsService } from "../safety/block-records.service";

function toPosition(cursor: string): { createdAt: Date; blockedId: string } {
  const { timestamp, id } = decodeCursor(cursor, "cursor");
  return { createdAt: timestamp, blockedId: id };
}

/** The people the caller blocked; never who blocked the caller. */
@Injectable()
export class BlockListService {
  constructor(
    private readonly records: BlockRecordsService,
    private readonly profiles: ProfileService,
  ) {}

  async list(
    blockerId: string,
    limit: number,
    cursor?: string,
  ): Promise<BlockListResponse> {
    // One extra row tells whether there is a next page.
    const rows = await this.records.listPage(blockerId, {
      limit: limit + 1,
      after: cursor === undefined ? undefined : toPosition(cursor),
    });
    const page = rows.slice(0, limit);
    const names = await this.profiles.getDisplayNames(
      page.map((row) => row.blockedId),
    );
    const last = rows.length > limit ? page.at(-1) : undefined;
    return {
      items: page.map((row) => ({
        userId: row.blockedId,
        displayName: names.get(row.blockedId) ?? "",
        blockedAt: row.createdAt.toISOString(),
      })),
      nextCursor: last
        ? encodeCursor({ timestamp: last.createdAt, id: last.blockedId })
        : null,
    };
  }
}
