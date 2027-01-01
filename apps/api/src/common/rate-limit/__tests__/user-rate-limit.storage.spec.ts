import { Clock } from "../../time/clock";
import { UserRateLimitStorage } from "../user-rate-limit.storage";

const SECOND = 1000;
const WINDOW_MS = 60 * SECOND;

class StubClock extends Clock {
  private current = Date.parse("2026-12-28T10:00:00Z");

  now(): Date {
    return new Date(this.current);
  }

  advance(ms: number): void {
    this.current += ms;
  }
}

const blockedFor = (seconds: number) => ({
  isBlocked: true,
  timeToBlockExpire: seconds,
});

describe("UserRateLimitStorage", () => {
  let clock: StubClock;
  let storage: UserRateLimitStorage;

  const hit = (key = "route-user", limit = 3, ttl = WINDOW_MS) =>
    storage.increment(key, ttl, limit);

  async function exhaust(limit = 3, key = "route-user"): Promise<void> {
    for (let count = 0; count < limit; count += 1) await hit(key, limit);
  }

  beforeEach(() => {
    clock = new StubClock();
    storage = new UserRateLimitStorage(clock);
  });

  it("starts the window with the first request and lets the limit pass", async () => {
    const first = await hit();
    await hit();
    const third = await hit();

    expect(first).toEqual({
      totalHits: 1,
      timeToExpire: 60,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
    expect(third).toMatchObject({ totalHits: 3, isBlocked: false });
  });

  it("blocks the request after the limit until the window ends", async () => {
    await exhaust();

    expect(await hit()).toEqual({
      totalHits: 4,
      timeToExpire: 60,
      isBlocked: true,
      timeToBlockExpire: 60,
    });
  });

  it("reports the seconds until the window ends, rounded up (AC-5, AC-6)", async () => {
    await exhaust();

    clock.advance(20 * SECOND);
    expect(await hit()).toMatchObject(blockedFor(40));
    clock.advance(39 * SECOND);
    expect(await hit()).toMatchObject(blockedFor(1));
    clock.advance(500);
    expect(await hit()).toMatchObject(blockedFor(1));
  });

  it("does not extend the window by rejected requests and starts a new one after it (AC-5, AC-6)", async () => {
    await exhaust();
    clock.advance(20 * SECOND);
    await hit();

    clock.advance(40 * SECOND);

    expect(await hit()).toEqual({
      totalHits: 1,
      timeToExpire: 60,
      isBlocked: false,
      timeToBlockExpire: 0,
    });
  });

  it("counts every key separately", async () => {
    await exhaust(3, "route-a");

    expect(await hit("route-b")).toMatchObject({
      totalHits: 1,
      isBlocked: false,
    });
  });

  it("counts calls that were started together exactly (AC-12 core)", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => hit("burst", 5)),
    );

    expect(results.filter((record) => !record.isBlocked)).toHaveLength(5);
    expect(results.filter((record) => record.isBlocked)).toHaveLength(15);
  });

  it("handles limit 1 with a window of 1 second", async () => {
    expect(await hit("tiny", 1, SECOND)).toMatchObject({ isBlocked: false });
    clock.advance(999);
    expect(await hit("tiny", 1, SECOND)).toMatchObject({
      isBlocked: true,
      timeToBlockExpire: 1,
    });
    clock.advance(1);
    expect(await hit("tiny", 1, SECOND)).toMatchObject({
      totalHits: 1,
      isBlocked: false,
    });
  });

  it("never lengthens the window when the clock jumps backwards", async () => {
    await exhaust();
    clock.advance(-10 * 60 * SECOND);

    const record = await hit();

    expect(record.totalHits).toBe(4);
    expect(record.timeToBlockExpire).toBe(60);
    clock.advance(10 * 60 * SECOND + WINDOW_MS);
    expect(await hit()).toMatchObject({ totalHits: 1, isBlocked: false });
  });

  it("drops counters once their window has ended", async () => {
    for (let user = 0; user < 100; user += 1) await hit(`route-user-${user}`);
    expect(storage.size()).toBe(100);

    clock.advance(WINDOW_MS);
    await hit("route-new-user");

    expect(storage.size()).toBe(1);
  });
});
