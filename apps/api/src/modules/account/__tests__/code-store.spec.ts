import type { ConfigService } from "@nestjs/config";
import { Clock } from "../../../common/time/clock";
import type { EnvironmentVariables } from "../../../config/environment";
import type { AccountRepository, StoredCode } from "../account.repository";
import { CodeStore } from "../code-store";
import {
  CODE_TTL_MS,
  MAX_FAILED_ATTEMPTS,
  hashCode,
} from "../domain/one-time-code";

const SECRET = "unit-test-secret-0123456789-0123456789";
const NOW = new Date("2026-12-14T10:00:00Z");

class FixedClock extends Clock {
  now(): Date {
    return NOW;
  }
}

function setup(stored: StoredCode | null) {
  const repository = {
    replaceCode: jest.fn().mockResolvedValue(undefined),
    findCode: jest.fn().mockResolvedValue(stored),
    recordFailedAttempt: jest.fn().mockResolvedValue(undefined),
    deleteCode: jest.fn().mockResolvedValue(undefined),
  };
  const config = { get: () => SECRET } as unknown as ConfigService<
    EnvironmentVariables,
    true
  >;
  const store = new CodeStore(
    config,
    repository as unknown as AccountRepository,
    new FixedClock(),
  );
  return { store, repository };
}

function codeRow(
  code: string,
  overrides: Partial<StoredCode> = {},
): StoredCode {
  return {
    codeHash: hashCode(code, SECRET),
    expiresAt: new Date(NOW.getTime() + CODE_TTL_MS),
    failedAttempts: 0,
    ...overrides,
  };
}

describe("CodeStore", () => {
  it("issues a six-digit code and stores only its hash", async () => {
    const { store, repository } = setup(null);

    const code = await store.issue("user-1");

    expect(code).toMatch(/^\d{6}$/);
    expect(repository.replaceCode).toHaveBeenCalledWith(
      "user-1",
      hashCode(code, SECRET),
      new Date(NOW.getTime() + CODE_TTL_MS),
    );
  });

  it("accepts the right code once and deletes it", async () => {
    const { store, repository } = setup(codeRow("123456"));

    await expect(store.consume("user-1", "123456")).resolves.toBe(true);
    expect(repository.deleteCode).toHaveBeenCalledWith("user-1");
  });

  it("counts a wrong code as a failed attempt", async () => {
    const { store, repository } = setup(codeRow("123456"));

    await expect(store.consume("user-1", "000000")).resolves.toBe(false);
    expect(repository.recordFailedAttempt).toHaveBeenCalledWith("user-1");
  });

  it("rejects an expired code", async () => {
    const { store } = setup(
      codeRow("123456", { expiresAt: new Date(NOW.getTime() - 1) }),
    );

    await expect(store.consume("user-1", "123456")).resolves.toBe(false);
  });

  it("locks the code after five failed attempts, even for the right code", async () => {
    const { store } = setup(
      codeRow("123456", { failedAttempts: MAX_FAILED_ATTEMPTS }),
    );

    await expect(store.consume("user-1", "123456")).resolves.toBe(false);
  });

  it("rejects when no code exists", async () => {
    const { store } = setup(null);

    await expect(store.consume("user-1", "123456")).resolves.toBe(false);
  });
});
