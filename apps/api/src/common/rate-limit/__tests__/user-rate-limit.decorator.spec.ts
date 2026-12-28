import { Reflector } from "@nestjs/core";
import { UserRateLimit } from "../user-rate-limit.decorator";
import { UserRateLimitGuard } from "../user-rate-limit.guard";

// Metadata key of @UseGuards (GUARDS_METADATA in @nestjs/common).
const GUARDS_METADATA = "__guards__";
const guardsOf = (target: object): unknown =>
  new Reflector().get<unknown>(GUARDS_METADATA, target as () => unknown);

describe("@UserRateLimit", () => {
  it.each([
    { limit: 0, windowSeconds: 60, argument: "limit" },
    { limit: -1, windowSeconds: 60, argument: "limit" },
    { limit: 2.5, windowSeconds: 60, argument: "limit" },
    { limit: 3, windowSeconds: 0, argument: "windowSeconds" },
    { limit: 3, windowSeconds: 1.5, argument: "windowSeconds" },
  ])(
    "rejects ($limit, $windowSeconds) naming $argument (AC-8)",
    ({ limit, windowSeconds, argument }) => {
      expect(() => UserRateLimit(limit, windowSeconds)).toThrow(
        `@UserRateLimit: ${argument} must be a positive integer`,
      );
    },
  );

  it("accepts the smallest valid limit and window (1, 1)", () => {
    expect(() => UserRateLimit(1, 1)).not.toThrow();
  });

  it("fails when the class is defined, i.e. at start-up", () => {
    expect(() => {
      class Misconfigured {
        @UserRateLimit(0, 60)
        handler(): string {
          return "never";
        }
      }
      return Misconfigured;
    }).toThrow("limit must be a positive integer");
  });

  it("attaches the guard to a method", () => {
    class OnMethod {
      @UserRateLimit(3, 60)
      handler(): string {
        return "ok";
      }
    }
    const handler = Object.getOwnPropertyDescriptor(
      OnMethod.prototype,
      "handler",
    )?.value as () => string;

    expect(guardsOf(handler)).toEqual([
      UserRateLimitGuard,
    ]);
  });

  it("attaches the guard to a controller class", () => {
    @UserRateLimit(3, 60)
    class OnClass {}

    expect(guardsOf(OnClass)).toEqual([
      UserRateLimitGuard,
    ]);
  });
});
