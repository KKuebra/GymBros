import { Logger } from "@nestjs/common";
import type { MediaService } from "../../media/media.service";
import type {
  AccountDeletionRepository,
  DeletionSummary,
} from "../account-deletion.repository";
import { AccountDeletionService } from "../account-deletion.service";

const SUMMARY: DeletionSummary = {
  userId: "user-1",
  photos: 2,
  trainingPosts: 1,
  matches: 1,
};

function setup(deleted: DeletionSummary | undefined) {
  const repository = { deleteUser: jest.fn().mockResolvedValue(deleted) };
  const media = { removeAllOfUser: jest.fn().mockResolvedValue(undefined) };
  const log = jest
    .spyOn(Logger.prototype, "log")
    .mockImplementation(() => undefined);
  const error = jest
    .spyOn(Logger.prototype, "error")
    .mockImplementation(() => undefined);
  const service = new AccountDeletionService(
    repository as unknown as AccountDeletionRepository,
    media as unknown as MediaService,
  );
  return { service, media, log, error };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("AccountDeletionService.deleteUser", () => {
  it("removes the files, logs the event and returns the summary", async () => {
    const { service, media, log } = setup(SUMMARY);

    await expect(service.deleteUser("user-1", "corr-1")).resolves.toEqual(
      SUMMARY,
    );
    expect(media.removeAllOfUser).toHaveBeenCalledWith("user-1");
    expect(log.mock.calls).toEqual([
      ["account_deleted userId=user-1 correlationId=corr-1"],
    ]);
  });

  it("logs a dash when there is no correlation id (operator script)", async () => {
    const { service, log } = setup(SUMMARY);

    await service.deleteUser("user-1");

    expect(log).toHaveBeenCalledWith(
      "account_deleted userId=user-1 correlationId=-",
    );
  });

  it("returns undefined for an unknown user and touches no files", async () => {
    const { service, media, log } = setup(undefined);

    await expect(service.deleteUser("user-1")).resolves.toBeUndefined();
    expect(media.removeAllOfUser).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it("AC-10: still succeeds when the files cannot be removed, and logs no path", async () => {
    const { service, media, error } = setup(SUMMARY);
    media.removeAllOfUser.mockRejectedValue(
      new Error("EACCES: /srv/media/user-1"),
    );

    await expect(service.deleteUser("user-1")).resolves.toEqual(SUMMARY);
    expect(error.mock.calls).toEqual([["media_cleanup_failed userId=user-1"]]);
  });
});
