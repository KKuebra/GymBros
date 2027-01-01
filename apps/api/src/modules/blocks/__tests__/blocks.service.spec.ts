import type {
  Transaction,
  TransactionRunner,
} from "../../../database/transaction";
import { decodeCursor, encodeCursor } from "../../match-chat/domain/cursor";
import type { ProfileService } from "../../profile/profile.service";
import type { BlockRecordsService } from "../../safety/block-records.service";
import { BlockListService } from "../block-list.service";
import { BlocksService } from "../blocks.service";
import type { PairContactService } from "../pair-contact.service";

const ME = "0198a000-0000-7000-8000-00000000000a";
const OTHER = "0198a000-0000-7000-8000-00000000000b";
const THIRD = "0198a000-0000-7000-8000-00000000000c";
const NEWER = new Date("2027-01-02T10:00:00.000Z");
const OLDER = new Date("2027-01-01T10:00:00.000Z");

describe("BlocksService", () => {
  const tx = {} as Transaction;

  function setup() {
    const records = {
      add: jest.fn().mockResolvedValue(undefined),
      remove: jest.fn().mockResolvedValue(undefined),
    };
    const contact = { erase: jest.fn().mockResolvedValue(undefined) };
    const transactions = {
      run: jest.fn((work: (handle: Transaction) => Promise<void>) => work(tx)),
    };
    const service = new BlocksService(
      records as unknown as BlockRecordsService,
      contact as unknown as PairContactService,
      transactions as unknown as TransactionRunner,
    );
    return { service, records, contact, transactions };
  }

  it("stores the block and erases the contact in one transaction (FR-3)", async () => {
    const { service, records, contact, transactions } = setup();

    await service.block(ME, OTHER);

    expect(transactions.run).toHaveBeenCalledTimes(1);
    expect(records.add).toHaveBeenCalledWith(ME, OTHER, tx);
    expect(contact.erase).toHaveBeenCalledWith(ME, OTHER, tx);
  });

  it("treats the id case-insensitively when blocking and unblocking", async () => {
    const { service, records } = setup();

    await service.block(ME, OTHER.toUpperCase());
    await service.unblock(ME, OTHER.toUpperCase());

    expect(records.add).toHaveBeenCalledWith(ME, OTHER, tx);
    expect(records.remove).toHaveBeenCalledWith(ME, OTHER);
  });

  it.each([
    ["the own id", ME],
    ["the own id in capitals", ME.toUpperCase()],
  ])("rejects %s without writing anything (AC-8)", async (_case, userId) => {
    const { service, transactions } = setup();

    await expect(service.block(ME, userId)).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      fieldErrors: [{ field: "userId", code: "CANNOT_BLOCK_SELF" }],
    });
    expect(transactions.run).not.toHaveBeenCalled();
  });
});

describe("BlockListService", () => {
  const newerRow = { blockedId: OTHER, createdAt: NEWER };
  const olderRow = { blockedId: THIRD, createdAt: OLDER };

  function setup(rows: (typeof newerRow)[], names: [string, string][] = []) {
    const records = { listPage: jest.fn().mockResolvedValue(rows) };
    const profiles = {
      getDisplayNames: jest.fn().mockResolvedValue(new Map(names)),
    };
    const service = new BlockListService(
      records as unknown as BlockRecordsService,
      profiles as unknown as ProfileService,
    );
    return { service, records };
  }

  it("maps rows to people, with an empty name when there is no profile (AC-15)", async () => {
    const { service } = setup([newerRow, olderRow], [[OTHER, "Jörg"]]);

    await expect(service.list(ME, 2)).resolves.toEqual({
      items: [
        {
          userId: OTHER,
          displayName: "Jörg",
          blockedAt: "2027-01-02T10:00:00.000Z",
        },
        {
          userId: THIRD,
          displayName: "",
          blockedAt: "2027-01-01T10:00:00.000Z",
        },
      ],
      nextCursor: null,
    });
  });

  it("points the cursor at the last item when there are more rows (AC-11)", async () => {
    const { service } = setup([newerRow, olderRow]);

    const page = await service.list(ME, 1);

    expect(page.items.map((item) => item.userId)).toEqual([OTHER]);
    expect(decodeCursor(page.nextCursor ?? "", "cursor")).toEqual({
      timestamp: NEWER,
      id: OTHER,
    });
  });

  it("continues after the position in the cursor (AC-11)", async () => {
    const { service, records } = setup([olderRow]);

    await service.list(ME, 1, encodeCursor({ timestamp: NEWER, id: OTHER }));

    expect(records.listPage).toHaveBeenCalledWith(ME, {
      limit: 2,
      after: newerRow,
    });
  });

  it.each(["%%%", ""])("rejects the malformed cursor '%s' (AC-13)", async (cursor) => {
    const { service } = setup([]);

    await expect(service.list(ME, 1, cursor)).rejects.toMatchObject({
      fieldErrors: [{ field: "cursor", code: "INVALID_VALUE" }],
    });
  });
});
