import { Injectable } from "@nestjs/common";
import type { ThrottlerStorage } from "@nestjs/throttler";
import { Clock } from "../time/clock";

/** Storage behind `@UserRateLimit`; its state is not shared with `@AuthRateLimit`. */
export const USER_RATE_LIMIT_STORAGE = Symbol("USER_RATE_LIMIT_STORAGE");

type ThrottlerStorageRecord = Awaited<
  ReturnType<ThrottlerStorage["increment"]>
>;

interface WindowEntry {
  hits: number;
  readonly expiresAt: number;
}

const MS_PER_SECOND = 1000;

function isOpen(entry: WindowEntry, now: number): boolean {
  return now < entry.expiresAt;
}

function secondsLeft(entry: WindowEntry, ttl: number, now: number): number {
  const seconds = Math.ceil((entry.expiresAt - now) / MS_PER_SECOND);
  const windowSeconds = Math.ceil(ttl / MS_PER_SECOND);
  // Clamped: a clock jump backwards never lengthens the window.
  return Math.min(Math.max(seconds, 1), windowSeconds);
}

interface WindowLimits {
  readonly ttl: number;
  readonly limit: number;
}

function toRecord(
  entry: WindowEntry,
  { ttl, limit }: WindowLimits,
  now: number,
): ThrottlerStorageRecord {
  const timeToExpire = secondsLeft(entry, ttl, now);
  const isBlocked = entry.hits > limit;
  return {
    totalHits: entry.hits,
    timeToExpire,
    isBlocked,
    timeToBlockExpire: isBlocked ? timeToExpire : 0,
  };
}

/**
 * Fixed-window counters on the injected `Clock` (ADR 2026-12-28). The window
 * starts with the first counted request; rejected requests only raise the
 * count, never the end of the window. In memory, one API process: counters
 * reset on restart. Expired entries are dropped lazily, no timers.
 */
@Injectable()
export class UserRateLimitStorage implements ThrottlerStorage {
  private readonly entries = new Map<string, WindowEntry>();
  private lastSweepSecond = Number.NaN;

  constructor(private readonly clock: Clock) {}

  /**
   * Counts one request. Works synchronously, so parallel requests are counted
   * exactly. `blockDuration` and the throttler name are not used: a rejected
   * request stays blocked until the window ends.
   */
  increment(
    key: string,
    ttl: number,
    limit: number,
  ): Promise<ThrottlerStorageRecord> {
    const now = this.clock.now().getTime();
    this.sweepExpired(now);
    const entry = this.openEntry(key, ttl, now);
    entry.hits += 1;
    return Promise.resolve(toRecord(entry, { ttl, limit }, now));
  }

  /** Number of stored counters (user × route). */
  size(): number {
    return this.entries.size;
  }

  private openEntry(key: string, ttl: number, now: number): WindowEntry {
    const existing = this.entries.get(key);
    if (existing && isOpen(existing, now)) return existing;
    const created: WindowEntry = { hits: 0, expiresAt: now + ttl };
    this.entries.set(key, created);
    return created;
  }

  /** Drops ended windows, at most once per clock second. */
  private sweepExpired(now: number): void {
    const second = Math.floor(now / MS_PER_SECOND);
    if (second === this.lastSweepSecond) return;
    this.lastSweepSecond = second;
    for (const [key, entry] of this.entries) {
      if (!isOpen(entry, now)) this.entries.delete(key);
    }
  }
}
