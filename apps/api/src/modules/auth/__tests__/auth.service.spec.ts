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

function storedUser(overrides: Partial<UserCredentials> = {}): UserCredentials {
  return {
    id: "user-1",
    passwordHash: "hash",
    emailVerifiedAt: null,
    locale: "de",
    ...overrides,
  };
}

function setupUsers(existing: UserCredentials | null) {
  const repository = {
    findUserByEmail: jest.fn().mockResolvedValue(existing),
    createUser: jest.fn().mockResolvedValue("user-new"),
    replaceUnverifiedUser: jest.fn().mockResolvedValue(undefined),
  };
  const service = new AuthService(
    repository as unknown as AuthRepository,
    {} as TokenService,
    new FixedClock(),
  );
  return { service, repository };
}

const REGISTRATION = {
  email: "anna@example.test",
  password: "Sup3rGeheim!",
  termsVersion: "2026-12-draft",
};

describe("AuthService.registerUnverified locale", () => {
  it("stores the request locale on a new account", async () => {
    const { service, repository } = setupUsers(null);

    const outcome = await service.registerUnverified({
      ...REGISTRATION,
      locale: "en",
    });

    expect(outcome).toEqual({
      kind: "created",
      userId: "user-new",
      locale: "en",
    });
    expect(repository.createUser).toHaveBeenCalledWith(
      expect.objectContaining({ locale: "en" }),
    );
  });

  it("stores German when the request has no locale", async () => {
    const { service, repository } = setupUsers(null);

    const outcome = await service.registerUnverified(REGISTRATION);

    expect(outcome).toMatchObject({ kind: "created", locale: "de" });
    expect(repository.createUser).toHaveBeenCalledWith(
      expect.objectContaining({ locale: "de" }),
    );
  });

  it("gives a replaced unverified account the new request locale", async () => {
    const { service, repository } = setupUsers(storedUser({ locale: "de" }));

    const outcome = await service.registerUnverified({
      ...REGISTRATION,
      locale: "en",
    });

    expect(outcome).toEqual({
      kind: "replaced",
      userId: "user-1",
      locale: "en",
    });
    expect(repository.replaceUnverifiedUser).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({ locale: "en" }),
    );
  });

  it("keeps the stored locale of a verified account and changes nothing", async () => {
    const { service, repository } = setupUsers(
      storedUser({ emailVerifiedAt: NOW, locale: "en" }),
    );

    const outcome = await service.registerUnverified({
      ...REGISTRATION,
      locale: "de",
    });

    expect(outcome).toEqual({ kind: "already-verified", locale: "en" });
    expect(repository.createUser).not.toHaveBeenCalled();
    expect(repository.replaceUnverifiedUser).not.toHaveBeenCalled();
  });
});

describe("AuthService.registerUnverified with a parallel sign-up", () => {
  it("replaces the account that the other request created first", async () => {
    const { service, repository } = setupUsers(null);
    repository.createUser.mockResolvedValue(undefined);
    repository.findUserByEmail
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(storedUser({ id: "user-first", locale: "de" }));

    const outcome = await service.registerUnverified({
      ...REGISTRATION,
      locale: "en",
    });

    expect(outcome).toEqual({
      kind: "replaced",
      userId: "user-first",
      locale: "en",
    });
    expect(repository.replaceUnverifiedUser).toHaveBeenCalledWith(
      "user-first",
      expect.objectContaining({ locale: "en" }),
    );
  });
});

describe("AuthService.findAccount", () => {
  it("returns the stored locale", async () => {
    const { service } = setupUsers(storedUser({ locale: "en" }));

    await expect(service.findAccount("anna@example.test")).resolves.toEqual({
      userId: "user-1",
      isVerified: false,
      locale: "en",
    });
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
