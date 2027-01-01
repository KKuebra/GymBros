import { performance } from "node:perf_hooks";
import { Clock } from "../../time/clock";
import { userRateLimitTracker } from "../user-rate-limit.guard";
import { UserRateLimitStorage } from "../user-rate-limit.storage";

const USERS = 10_000;
const ROUTES = 5;
const WINDOW_MS = 60_000;
const P95_BOUND_MS = 5;

class FixedClock extends Clock {
  now(): Date {
    return new Date("2026-12-28T10:00:00Z");
  }
}

function percentile(samples: number[], share: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  const index = Math.min(
    sorted.length - 1,
    Math.ceil(share * sorted.length) - 1,
  );
  return sorted[index] ?? 0;
}

describe("UserRateLimit performance", () => {
  it(`keeps p95 per request below ${P95_BOUND_MS} ms for ${USERS} users × ${ROUTES} routes`, async () => {
    const storage = new UserRateLimitStorage(new FixedClock());
    const samples: number[] = [];

    for (let user = 0; user < USERS; user += 1) {
      const request = { user: { userId: `user-${user}` }, ip: "203.0.113.1" };
      for (let route = 0; route < ROUTES; route += 1) {
        const started = performance.now();
        const tracker = userRateLimitTracker(request);
        await storage.increment(
          `Route${route}.handler-${tracker}`,
          WINDOW_MS,
          60,
        );
        samples.push(performance.now() - started);
      }
    }

    const p95 = percentile(samples, 0.95);
    process.stdout.write(
      `UserRateLimit p95 per request: ${p95.toFixed(4)} ms (${samples.length} requests)\n`,
    );
    expect(storage.size()).toBe(USERS * ROUTES);
    expect(p95).toBeLessThan(P95_BOUND_MS);
  });
});
