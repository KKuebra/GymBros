import type { ExclusionsRepository } from "../exclusions.repository";
import { ExclusionsService } from "../exclusions.service";

const VIEWER = "viewer";

interface Hidden {
  userIds?: string[];
  postIds?: string[];
  messageIds?: string[];
}

function setup({ userIds = [], postIds = [], messageIds = [] }: Hidden = {}) {
  const repository = {
    listUserIds: jest.fn().mockResolvedValue(userIds),
    listPostIds: jest.fn().mockResolvedValue(postIds),
    listMessageIds: jest.fn().mockResolvedValue(messageIds),
  };
  const service = new ExclusionsService(
    repository as unknown as ExclusionsRepository,
  );
  return { service, repository };
}

describe("ExclusionsService.forViewer", () => {
  it("returns the hidden people, posts and messages of the viewer (A1, A2)", async () => {
    const { service, repository } = setup({
      userIds: ["blocked", "hidden"],
      postIds: ["post"],
      messageIds: ["message"],
    });

    await expect(service.forViewer(VIEWER)).resolves.toEqual({
      userIds: new Set(["blocked", "hidden"]),
      postIds: new Set(["post"]),
      messageIds: new Set(["message"]),
    });
    expect(repository.listUserIds).toHaveBeenCalledWith(VIEWER);
    expect(repository.listPostIds).toHaveBeenCalledWith(VIEWER);
    expect(repository.listMessageIds).toHaveBeenCalledWith(VIEWER);
  });

  it("never excludes the viewer, even when auto-hidden (A1)", async () => {
    const { service } = setup({ userIds: [VIEWER, "other"] });

    const exclusions = await service.forViewer(VIEWER);

    expect([...exclusions.userIds]).toEqual(["other"]);
  });

  it("contains a person once who is hidden for several reasons (A1)", async () => {
    const { service } = setup({ userIds: ["other", "other"] });

    const exclusions = await service.forViewer(VIEWER);

    expect([...exclusions.userIds]).toEqual(["other"]);
  });

  it("is empty when nothing is hidden", async () => {
    const { service } = setup();

    await expect(service.forViewer(VIEWER)).resolves.toEqual({
      userIds: new Set(),
      postIds: new Set(),
      messageIds: new Set(),
    });
  });
});
