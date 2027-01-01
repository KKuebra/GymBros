import type { AuthService } from "../../auth/auth.service";
import type { AccountDeletionService } from "../account-deletion.service";
import { SelfDeletionService } from "../self-deletion.service";

const SUMMARY = { userId: "user-1", photos: 0, trainingPosts: 0, matches: 0 };

function setup(passwordMatches: boolean | null) {
  const auth = {
    verifyUserPassword: jest.fn().mockResolvedValue(passwordMatches),
  };
  const deletion = { deleteUser: jest.fn().mockResolvedValue(SUMMARY) };
  const service = new SelfDeletionService(
    auth as unknown as AuthService,
    deletion as unknown as AccountDeletionService,
  );
  return { service, auth, deletion };
}

describe("SelfDeletionService.deleteOwnAccount", () => {
  it("deletes the account when the password is right", async () => {
    const { service, auth, deletion } = setup(true);

    await service.deleteOwnAccount("user-1", "right", "corr-1");

    expect(auth.verifyUserPassword).toHaveBeenCalledWith("user-1", "right");
    expect(deletion.deleteUser).toHaveBeenCalledWith("user-1", "corr-1");
  });

  it("AC-4: answers WRONG_PASSWORD and deletes nothing", async () => {
    const { service, deletion } = setup(false);

    await expect(
      service.deleteOwnAccount("user-1", "wrong"),
    ).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      fieldErrors: [{ field: "password", code: "WRONG_PASSWORD" }],
    });
    expect(deletion.deleteUser).not.toHaveBeenCalled();
  });

  it("answers 401 for a user that no longer exists", async () => {
    const { service, deletion } = setup(null);

    await expect(
      service.deleteOwnAccount("user-1", "right"),
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHENTICATED" });
    expect(deletion.deleteUser).not.toHaveBeenCalled();
  });

  it("AC-8: answers 401 when a parallel request deleted the account first", async () => {
    const { service, deletion } = setup(true);
    deletion.deleteUser.mockResolvedValue(undefined);

    await expect(
      service.deleteOwnAccount("user-1", "right"),
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHENTICATED" });
  });
});
