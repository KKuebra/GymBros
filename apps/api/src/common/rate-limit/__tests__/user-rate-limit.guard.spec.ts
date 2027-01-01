import { Logger } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ThrottlerException } from "@nestjs/throttler";
import { Clock } from "../../time/clock";
import { UserRateLimit } from "../user-rate-limit.decorator";
import {
  FALLBACK_TRACKER,
  UserRateLimitGuard,
  userRateLimitTracker,
} from "../user-rate-limit.guard";
import { UserRateLimitStorage } from "../user-rate-limit.storage";

const CORRELATION_ID = "corr-guard-0001";

class FixedClock extends Clock {
  now(): Date {
    return new Date("2026-12-28T10:00:00Z");
  }
}

class LimitedController {
  @UserRateLimit(2, 60)
  first(): string {
    return "first";
  }

  @UserRateLimit(2, 60)
  second(): string {
    return "second";
  }
}

type Handler = "first" | "second";

interface FakeRequest {
  readonly user?: { readonly userId: string; readonly sessionId: string };
  readonly ip?: string;
  readonly body?: unknown;
  readonly headers?: Record<string, string>;
}

function handlerOf(name: Handler): () => string {
  const descriptor = Object.getOwnPropertyDescriptor(
    LimitedController.prototype,
    name,
  );
  return descriptor?.value as () => string;
}

function contextFor(handler: Handler, request: FakeRequest): ExecutionContext {
  const response = {
    header: jest.fn(),
    setHeader: jest.fn(),
    getHeader: (name: string) =>
      name === "x-correlation-id" ? CORRELATION_ID : undefined,
  };
  const http = {
    getRequest: () => request,
    getResponse: () => response,
    getNext: () => undefined,
  };
  return {
    getClass: () => LimitedController,
    getHandler: () => handlerOf(handler),
    getType: () => "http",
    getArgs: () => [request, response],
    switchToHttp: () => http,
  } as unknown as ExecutionContext;
}

const userRequest = (userId: string): FakeRequest => ({
  user: { userId, sessionId: "session-1" },
  ip: "203.0.113.7",
});

describe("userRateLimitTracker (AC-9)", () => {
  it("keys an authenticated request by the user id", () => {
    expect(userRateLimitTracker(userRequest("user-a"))).toBe("user:user-a");
  });

  it("ignores the client IP when there is a user", () => {
    const fromOtherIp = { ...userRequest("user-a"), ip: "198.51.100.1" };
    expect(userRateLimitTracker(fromOtherIp)).toBe("user:user-a");
  });

  it("falls back to the client IP without an authenticated user", () => {
    expect(userRateLimitTracker({ ip: "203.0.113.7" })).toBe(
      "ip:203.0.113.7",
    );
    expect(userRateLimitTracker({ user: null, ip: "203.0.113.7" })).toBe(
      "ip:203.0.113.7",
    );
  });

  it("returns a fixed key without user and IP, and never throws", () => {
    expect(userRateLimitTracker({})).toBe(FALLBACK_TRACKER);
    expect(userRateLimitTracker(undefined)).toBe(FALLBACK_TRACKER);
    expect(userRateLimitTracker({ user: { userId: "" }, ip: "" })).toBe(
      FALLBACK_TRACKER,
    );
  });
});

describe("UserRateLimitGuard", () => {
  let storage: UserRateLimitStorage;
  let guard: UserRateLimitGuard;
  let warn: jest.SpyInstance;

  const keysUsed = (spy: jest.SpyInstance): unknown[] =>
    spy.mock.calls.map((call: unknown[]) => call[0]);

  beforeEach(async () => {
    storage = new UserRateLimitStorage(new FixedClock());
    guard = new UserRateLimitGuard(
      { throttlers: [{ limit: 100_000, ttl: 60_000 }] },
      storage,
      new Reflector(),
    );
    await guard.onModuleInit();
    warn = jest.spyOn(Logger.prototype, "warn").mockImplementation(() => {
      return undefined;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses the decorator limit, not the global one", async () => {
    const request = userRequest("user-a");
    await guard.canActivate(contextFor("first", request));
    await guard.canActivate(contextFor("first", request));

    await expect(
      guard.canActivate(contextFor("first", request)),
    ).rejects.toBeInstanceOf(ThrottlerException);
  });

  it("keeps a separate counter per handler and per user (FR-2, FR-3)", async () => {
    const increment = jest.spyOn(storage, "increment");

    await guard.canActivate(contextFor("first", userRequest("user-a")));
    await guard.canActivate(contextFor("second", userRequest("user-a")));
    await guard.canActivate(contextFor("first", userRequest("user-b")));
    await guard.canActivate(contextFor("first", userRequest("user-a")));

    const [firstA, secondA, firstB, firstAAgain] = keysUsed(increment);
    expect(new Set([firstA, secondA, firstB]).size).toBe(3);
    expect(firstAAgain).toBe(firstA);
  });

  it("logs one rate_limited line with route, user id and correlation id only (AC-11)", async () => {
    const request: FakeRequest = {
      ...userRequest("user-a"),
      body: { text: "geheim4711" },
      headers: { authorization: "Bearer secret-token" },
    };
    await guard.canActivate(contextFor("second", request));
    await guard.canActivate(contextFor("second", request));

    await expect(
      guard.canActivate(contextFor("second", request)),
    ).rejects.toBeInstanceOf(ThrottlerException);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith(
      `rate_limited route=LimitedController.second userId=user-a correlationId=${CORRELATION_ID}`,
    );
  });

  it("does not log the IP for a request without user", async () => {
    const request: FakeRequest = { ip: "203.0.113.9" };
    await guard.canActivate(contextFor("first", request));
    await guard.canActivate(contextFor("first", request));

    await expect(
      guard.canActivate(contextFor("first", request)),
    ).rejects.toBeInstanceOf(ThrottlerException);

    expect(warn).toHaveBeenCalledWith(
      `rate_limited route=LimitedController.first userId=- correlationId=${CORRELATION_ID}`,
    );
  });
});
