/**
 * Port: is this session still alive? Implemented by the `auth` module
 * (ADR 2026-12-11-access-token-session-check); the guard asks on every request.
 */
export abstract class SessionStatusReader {
  abstract isActive(userId: string, sessionId: string): Promise<boolean>;
}
