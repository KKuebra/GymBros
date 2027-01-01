import type { TokenPair } from "@/shared/api";

/** Persistent storage of the token pair (expo-secure-store in the app). */
export type TokenStore = {
  readonly load: () => Promise<TokenPair | undefined>;
  readonly save: (tokens: TokenPair) => Promise<void>;
  readonly clear: () => Promise<void>;
};

type TokenSessionDeps = {
  readonly store: TokenStore;
  /** Exchanges a refresh token for a new pair; rejects when the session is invalid. */
  readonly exchange: (refreshToken: string) => Promise<TokenPair>;
  /** Called when the session ended because a refresh failed. */
  readonly onEnded: () => void;
};

/** Holds the tokens in memory and rotates them; one refresh at a time. */
export class TokenSession {
  private tokens: TokenPair | undefined;
  private pendingRefresh: Promise<string | undefined> | undefined;

  constructor(private readonly deps: TokenSessionDeps) {}

  /** Loads a stored session; true when one exists. */
  async restore(): Promise<boolean> {
    this.tokens = await this.deps.store.load();
    return this.tokens !== undefined;
  }

  async start(tokens: TokenPair): Promise<void> {
    this.tokens = tokens;
    await this.deps.store.save(tokens);
  }

  getAccessToken(): string | undefined {
    return this.tokens?.accessToken;
  }

  getRefreshToken(): string | undefined {
    return this.tokens?.refreshToken;
  }

  /** Forgets the session locally (sign-out and failed refresh). */
  async clear(): Promise<void> {
    this.tokens = undefined;
    await this.deps.store.clear();
  }

  /** Fresh access token, or undefined when the session is over. */
  refresh(): Promise<string | undefined> {
    this.pendingRefresh ??= this.rotate().finally(() => {
      this.pendingRefresh = undefined;
    });
    return this.pendingRefresh;
  }

  private async rotate(): Promise<string | undefined> {
    const current = this.tokens;
    if (current === undefined) return undefined;
    try {
      const next = await this.deps.exchange(current.refreshToken);
      await this.start(next);
      return next.accessToken;
    } catch {
      // An invalid or reused refresh token ends the session; the user signs in again.
      await this.clear();
      this.deps.onEnded();
      return undefined;
    }
  }
}
