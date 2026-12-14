import type { TokenPair } from "@/shared/api";
import { TokenSession } from "../model/token-session";
import type { TokenStore } from "../model/token-session";

const pair = (suffix: string): TokenPair => ({
  accessToken: `access-${suffix}`,
  accessTokenExpiresAt: "2026-12-14T10:00:00Z",
  refreshToken: `refresh-${suffix}`,
  refreshTokenExpiresAt: "2027-01-14T10:00:00Z",
});

function setup(exchange: (refreshToken: string) => Promise<TokenPair>) {
  const store: TokenStore = {
    load: jest.fn().mockResolvedValue(undefined),
    save: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
  };
  const onEnded = jest.fn();
  return {
    store,
    onEnded,
    session: new TokenSession({ store, exchange, onEnded }),
  };
}

describe("TokenSession", () => {
  it("stores the pair on start and exposes the access token", async () => {
    const { session, store } = setup(jest.fn());

    await session.start(pair("1"));

    expect(session.getAccessToken()).toBe("access-1");
    expect(store.save).toHaveBeenCalledWith(pair("1"));
  });

  it("rotates the tokens on refresh and shares one call between concurrent refreshes", async () => {
    const exchange = jest.fn().mockResolvedValue(pair("2"));
    const { session } = setup(exchange);
    await session.start(pair("1"));

    const results = await Promise.all([session.refresh(), session.refresh()]);

    expect(results).toEqual(["access-2", "access-2"]);
    expect(exchange).toHaveBeenCalledTimes(1);
    expect(exchange).toHaveBeenCalledWith("refresh-1");
  });

  it("ends the session when the refresh token is rejected", async () => {
    const { session, store, onEnded } = setup(
      jest.fn().mockRejectedValue(new Error("401")),
    );
    await session.start(pair("1"));

    const result = await session.refresh();

    expect(result).toBeUndefined();
    expect(session.getAccessToken()).toBeUndefined();
    expect(store.clear).toHaveBeenCalled();
    expect(onEnded).toHaveBeenCalledTimes(1);
  });

  it("returns nothing when there is no session to refresh", async () => {
    const { session } = setup(jest.fn());

    await expect(session.refresh()).resolves.toBeUndefined();
  });
});
