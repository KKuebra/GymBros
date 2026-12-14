import { Clock } from "../../../common/time/clock";
import type { MatchService } from "../match.service";
import type { MessageRepository, MessageRow } from "../message.repository";
import { MessageService } from "../message.service";

const NOW = new Date("2026-12-14T10:00:00Z");
const OUTGOING = { clientMessageId: "client-message-0001", body: "Hallo" };

class FixedClock extends Clock {
  now(): Date {
    return NOW;
  }
}

const row: MessageRow = {
  id: "message-1",
  senderId: "me",
  clientMessageId: OUTGOING.clientMessageId,
  body: "Hallo",
  createdAt: NOW,
};

function setup(
  insertResult: MessageRow | undefined,
  existing: MessageRow | null = null,
) {
  const repository = {
    insert: jest.fn().mockResolvedValue(insertResult),
    findByClientId: jest.fn().mockResolvedValue(existing),
  };
  const matches = { requirePartnerId: jest.fn().mockResolvedValue("partner") };
  const service = new MessageService(
    matches as unknown as MatchService,
    repository as unknown as MessageRepository,
    new FixedClock(),
  );
  return { service, repository, matches };
}

describe("MessageService.send", () => {
  it("returns the stored message as mine, with the client id", async () => {
    const { service } = setup(row);

    await expect(service.send("me", "match-1", OUTGOING)).resolves.toEqual({
      id: "message-1",
      author: "me",
      body: "Hallo",
      createdAt: NOW.toISOString(),
      clientMessageId: OUTGOING.clientMessageId,
    });
  });

  it("returns the original message when the same id and text are sent again", async () => {
    const { service } = setup(undefined, row);

    await expect(
      service.send("me", "match-1", OUTGOING),
    ).resolves.toMatchObject({ id: "message-1" });
  });

  it("conflicts when the same id is sent with another text", async () => {
    const { service } = setup(undefined, { ...row, body: "Anderer Text" });

    await expect(service.send("me", "match-1", OUTGOING)).rejects.toMatchObject(
      {
        code: "IDEMPOTENCY_CONFLICT",
      },
    );
  });

  it("rejects an empty message before touching the database", async () => {
    const { service, repository } = setup(row);

    await expect(
      service.send("me", "match-1", { ...OUTGOING, body: "" }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it("answers 404 when the caller is not in the match", async () => {
    const { service, matches } = setup(row);
    matches.requirePartnerId.mockRejectedValue(
      Object.assign(new Error("x"), { status: 404 }),
    );

    await expect(
      service.send("stranger", "match-1", OUTGOING),
    ).rejects.toMatchObject({ status: 404 });
  });
});
