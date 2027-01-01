import { ApiError, NETWORK_ERROR_CODE } from "../api-error";
import { apiRequest, setAuthHandler } from "../client";

const json = (status: number, body: unknown): Response =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

describe("apiRequest", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
    setAuthHandler({
      getAccessToken: () => "old",
      refresh: () => Promise.resolve("new"),
    });
  });

  afterEach(() => setAuthHandler(undefined));

  it("sends the bearer token and returns the parsed body", async () => {
    fetchMock.mockResolvedValue(json(200, { userId: "u1" }));

    const result = await apiRequest("/me");

    expect(result).toEqual({ userId: "u1" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.example.com/v1/me");
    expect(init.headers).toMatchObject({ Authorization: "Bearer old" });
  });

  it("refreshes once on 401 and retries with the new token", async () => {
    fetchMock
      .mockResolvedValueOnce(json(401, { code: "UNAUTHENTICATED" }))
      .mockResolvedValueOnce(json(200, { ok: true }));

    await expect(apiRequest("/me")).resolves.toEqual({ ok: true });

    const [, retry] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(retry.headers).toMatchObject({ Authorization: "Bearer new" });
  });

  it("sends no token to public endpoints and does not refresh on their 401", async () => {
    fetchMock.mockResolvedValue(json(401, { code: "INVALID_CREDENTIALS" }));

    await expect(
      apiRequest("/auth/sessions", { method: "POST", auth: false, body: {} }),
    ).rejects.toMatchObject({
      status: 401,
      code: "INVALID_CREDENTIALS",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).not.toHaveProperty("Authorization");
  });

  it("maps problem details with field errors to an ApiError", async () => {
    fetchMock.mockResolvedValue(
      json(400, {
        code: "VALIDATION_ERROR",
        errors: [{ field: "password", code: "TOO_SHORT" }],
      }),
    );

    const error = await apiRequest("/accounts").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).hasFieldCode("password", "TOO_SHORT")).toBe(
      true,
    );
  });

  it("reports a network failure with its own code", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));

    await expect(apiRequest("/me")).rejects.toMatchObject({
      status: 0,
      code: NETWORK_ERROR_CODE,
    });
  });

  it("reports an expo/fetch transport failure as a network failure", async () => {
    fetchMock.mockRejectedValue(
      new Error("fetch failed: The request timed out."),
    );

    await expect(apiRequest("/me")).rejects.toMatchObject({
      code: NETWORK_ERROR_CODE,
    });
  });

  it("passes an error raised while building the request through unchanged", async () => {
    const cause = new Error("Unsupported FormDataPart implementation");
    fetchMock.mockRejectedValue(cause);

    await expect(apiRequest("/me")).rejects.toBe(cause);
  });

  it("logs the cause of a failed request in development, without the body", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));

    await apiRequest("/me/profile/photo", {
      method: "PUT",
      body: { secret: "do-not-log" },
    }).catch(() => undefined);

    expect(warn).toHaveBeenCalledWith(
      "[api] PUT /me/profile/photo failed before a response: TypeError: Network request failed",
    );
    expect(JSON.stringify(warn.mock.calls)).not.toContain("do-not-log");
    warn.mockRestore();
  });

  it("returns undefined for 204", async () => {
    fetchMock.mockResolvedValue(json(204, undefined));

    await expect(
      apiRequest("/auth/sessions/current", { method: "DELETE" }),
    ).resolves.toBeUndefined();
  });
});
