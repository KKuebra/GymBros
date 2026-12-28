import { Logger } from "@nestjs/common";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { AuthService } from "../../auth/auth.service";
import { TermsService } from "../terms.service";

function setup(stored: string | null = "2026-12-draft", changed = true) {
  const auth = {
    getTermsVersion: jest.fn().mockResolvedValue(stored),
    recordTermsAcceptance: jest.fn().mockResolvedValue(changed),
  };
  const log = jest
    .spyOn(Logger.prototype, "log")
    .mockImplementation(() => undefined);
  const service = new TermsService(auth as unknown as AuthService);
  return { service, auth, log };
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe("TermsService.isAcceptanceRequired", () => {
  it("is true for an outdated stored version", async () => {
    const { service } = setup("2026-12-draft");

    await expect(service.isAcceptanceRequired("user-1")).resolves.toBe(true);
  });

  it("is false for the current stored version", async () => {
    const { service } = setup(CURRENT_TERMS_VERSION);

    await expect(service.isAcceptanceRequired("user-1")).resolves.toBe(false);
  });

  it("answers 401 for a user that no longer exists", async () => {
    const { service } = setup(null);

    await expect(service.isAcceptanceRequired("user-1")).rejects.toMatchObject(
      { status: 401, code: "UNAUTHENTICATED" },
    );
  });
});

describe("TermsService.accept", () => {
  it.each([
    ["", "REQUIRED"],
    ["   ", "REQUIRED"],
    ["2026-12-draft", "TERMS_VERSION_OUTDATED"],
    ["2027-02", "TERMS_VERSION_OUTDATED"],
    ["abc", "TERMS_VERSION_OUTDATED"],
  ])("rejects %p with %s and writes nothing", async (version, code) => {
    const { service, auth, log } = setup();

    await expect(service.accept("user-1", version)).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      fieldErrors: [{ field: "version", code }],
    });
    expect(auth.recordTermsAcceptance).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it("records the current version and logs the event with the user id only", async () => {
    const { service, auth, log } = setup();

    await service.accept("user-1", CURRENT_TERMS_VERSION);

    expect(auth.recordTermsAcceptance).toHaveBeenCalledTimes(1);
    expect(auth.recordTermsAcceptance).toHaveBeenCalledWith(
      "user-1",
      CURRENT_TERMS_VERSION,
    );
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith("terms_accepted userId=user-1");
  });

  it("does not log again when the version was already stored", async () => {
    const { service, log } = setup(CURRENT_TERMS_VERSION, false);

    await service.accept("user-1", CURRENT_TERMS_VERSION);

    expect(log).not.toHaveBeenCalled();
  });
});
