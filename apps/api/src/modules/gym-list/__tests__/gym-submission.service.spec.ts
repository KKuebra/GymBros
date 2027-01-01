import type { CreateGymRequest } from "@gymbro/shared";
import type { StoredGym } from "../domain/gym-mapper";
import type {
  GymSubmissionRepository,
  PendingGymStore,
} from "../gym-submission.repository";
import { GymSubmissionService } from "../gym-submission.service";

const REQUEST: CreateGymRequest = {
  name: "Iron Box",
  city: "Köln",
  countryCode: "DE",
};

const storedGym = (id: string): StoredGym => ({
  ...REQUEST,
  id,
  status: "pending",
  isWellpass: false,
});

function setup(state: { duplicate?: StoredGym; pending: number }) {
  const store = {
    findDuplicate: jest.fn().mockResolvedValue(state.duplicate),
    count: jest.fn().mockResolvedValue(state.pending),
    insert: jest.fn().mockResolvedValue(storedGym("new-gym")),
  };
  const withCreatorLock = jest.fn(
    (_userId: string, work: (pendingGyms: PendingGymStore) => unknown) =>
      work(store),
  );
  const service = new GymSubmissionService({
    withCreatorLock,
  } as unknown as GymSubmissionRepository);
  return { service, store, withCreatorLock };
}

describe("GymSubmissionService.submit", () => {
  it("creates a pending gym under the caller's lock", async () => {
    const { service, store, withCreatorLock } = setup({ pending: 2 });

    const result = await service.submit("user-1", REQUEST);

    expect(result.created).toBe(true);
    expect(result.gym).toMatchObject({ id: "new-gym", status: "pending" });
    expect(store.insert).toHaveBeenCalledWith(REQUEST);
    expect(withCreatorLock).toHaveBeenCalledWith(
      "user-1",
      expect.any(Function),
    );
  });

  it("returns the existing gym for a duplicate, even at the limit (FR-11)", async () => {
    const { service, store } = setup({
      duplicate: storedGym("old-gym"),
      pending: 3,
    });

    const result = await service.submit("user-1", REQUEST);

    expect(result.created).toBe(false);
    expect(result.gym.id).toBe("old-gym");
    expect(store.insert).not.toHaveBeenCalled();
  });

  it("rejects a fourth pending gym and creates nothing (FR-12)", async () => {
    const { service, store } = setup({ pending: 3 });

    await expect(service.submit("user-1", REQUEST)).rejects.toMatchObject({
      status: 409,
      code: "PENDING_GYM_LIMIT",
    });
    expect(store.insert).not.toHaveBeenCalled();
  });
});
