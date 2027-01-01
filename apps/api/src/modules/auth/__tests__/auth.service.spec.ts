import { Clock } from "../../../common/time/clock";
import { AuthService } from "../auth.service";
import type { AuthRepository, StoredRefreshToken } from "../auth.repository";
import { hashPassword } from "../domain/password-hasher";
import type { TokenService } from "../token.service";

const NOW = new Date("2026-12-14T10:00:00Z");
const IN_ONE_DAY = new Date("2026-12-15T10:00:00Z");

class FixedClock extends Clock {
  now(): Date {
    return NOW;
  }
}

function storedToken(
  overrides: Partial<StoredRefreshToken> = {},
): StoredRefreshToken {
  return {
    id: "token-1",
    userId: "user-1",
    familyId: "family-1",
    expiresAt: IN_ONE_DAY,
    usedAt: null,
    revokedAt: null,
    ...overrides,
  };
}

function setup(token: StoredRefreshToken | null, claimable = true) {
  const repository = {
    findRefreshToken: jest.fn().mockResolvedValue(token),
    markRefreshTokenUsed: jest.fn().mockResolvedValue(claimable),
    revokeFamily: jest.fn().mockResolvedValue(undefined),
  };
  const tokens = {
    continueSession: jest.fn().mockResolvedValue({ accessToken: "next" }),
  };
  const service = new AuthService(
    repository as unknown as AuthRepository,
    tokens as unknown as TokenService,
    new FixedClock(),
  );
  return { service, repository, tokens };
}

describe("AuthService.refresh", () => {
  it("rotates a valid token within its session", async () => {
    const { service, tokens } = setup(storedToken());

    await service.refresh("opaque");

    expect(tokens.continueSession).toHaveBeenCalledWith("user-1", "family-1");
  });

  it("rejects an unknown token", async () => {
    const { service } = setup(null);

    await expect(service.refresh("opaque")).rejects.toMatchObject({
      code: "REFRESH_TOKEN_INVALID",
    });
  });

  it("rejects an expired token", async () => {
    const { service } = setup(
      storedToken({ expiresAt: new Date("2026-12-14T09:00:00Z") }),
    );

    await expect(service.refresh("opaque")).rejects.toMatchObject({
      code: "REFRESH_TOKEN_INVALID",
    });
  });

  it("revokes the whole session when a used token is presented again", async () => {
    const { service, repository } = setup(storedToken({ usedAt: NOW }));

    await expect(service.refresh("opaque")).rejects.toMatchObject({
      code: "REFRESH_TOKEN_INVALID",
    });
    expect(repository.revokeFamily).toHaveBeenCalledWith("family-1", NOW);
  });

  it("revokes the session when another request claimed the token first", async () => {
    const { service, repository } = setup(storedToken(), false);

    await expect(service.refresh("opaque")).rejects.toMatchObject({
      code: "REFRESH_TOKEN_INVALID",
    });
    expect(repository.revokeFamily).toHaveBeenCalledWith("family-1", NOW);
  });
});

describe("AuthService.verifyUserPassword (AC-4)", () => {
  const PASSWORD = "Sup3rGeheim!";

  function setupPassword(passwordHash: string | null): AuthService {
    const repository = {
      findPasswordHash: jest.fn().mockResolvedValue(passwordHash),
    };
    return new AuthService(
      repository as unknown as AuthRepository,
      {} as TokenService,
      new FixedClock(),
    );
  }

  it("is true for the right password", async () => {
    const service = setupPassword(await hashPassword(PASSWORD));

    await expect(service.verifyUserPassword("user-1", PASSWORD)).resolves.toBe(
      true,
    );
  });

  it.each([
    ["a wrong password", "Wr0ngGeheim!"],
    ["a different case", "sup3rgeheim!"],
    ["a trailing space", `${PASSWORD} `],
  ])("is false for %s", async (_case, attempt) => {
    const service = setupPassword(await hashPassword(PASSWORD));

    await expect(service.verifyUserPassword("user-1", attempt)).resolves.toBe(
      false,
    );
  });

  it("is null for a user that does not exist", async () => {
    const service = setupPassword(null);

    await expect(
      service.verifyUserPassword("user-1", PASSWORD),
    ).resolves.toBeNull();
  });
});

describe("AuthService.recordTermsAcceptance", () => {
  function setupTerms(changed: boolean) {
    const repository = {
      recordTermsAcceptance: jest.fn().mockResolvedValue(changed),
    };
    const service = new AuthService(
      repository as unknown as AuthRepository,
      {} as TokenService,
      new FixedClock(),
    );
    return { service, repository };
  }

  it("writes the version with the clock's time when it differs", async () => {
    const { service, repository } = setupTerms(true);

    await expect(
      service.recordTermsAcceptance("user-1", "terms-v2"),
    ).resolves.toBe(true);
    expect(repository.recordTermsAcceptance).toHaveBeenCalledWith(
      "user-1",
      "terms-v2",
      NOW,
    );
  });

  it("reports no change when the version is already stored", async () => {
    const { service } = setupTerms(false);

    await expect(
      service.recordTermsAcceptance("user-1", "terms-v2"),
    ).resolves.toBe(false);
  });
});
