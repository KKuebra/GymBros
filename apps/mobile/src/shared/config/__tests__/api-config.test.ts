import { API_VERSION_PREFIX } from "@gymbro/shared";
import { buildApiUrl, readApiConfig } from "../api-config";

const VARIABLE = "EXPO_PUBLIC_API_BASE_URL";

function errorOf(action: () => unknown): Error {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) return error;
  }
  throw new Error("Expected the action to throw an Error.");
}

describe("api config", () => {
  it("AC-3 imports API_VERSION_PREFIX '/v1' from @gymbro/shared", () => {
    expect(API_VERSION_PREFIX).toBe("/v1");
  });

  it.each(["https://api.example.com", "https://api.example.com/"])(
    "AC-3 builds https://api.example.com/v1 from %p without a double slash",
    (baseUrl) => {
      expect(buildApiUrl(baseUrl, false)).toBe("https://api.example.com/v1");
    },
  );

  it.each([undefined, "", "   ", "not a url", "ftp://api.example.com"])(
    "AC-4 rejects %p without __DEV__, naming the variable but not the value",
    (baseUrl) => {
      const error = errorOf(() => buildApiUrl(baseUrl, false));

      expect(error.message).toContain(VARIABLE);
      if (baseUrl?.trim()) expect(error.message).not.toContain(baseUrl);
    },
  );

  it("AC-5 rejects http://localhost:3000 without __DEV__", () => {
    const error = errorOf(() => buildApiUrl("http://localhost:3000", false));

    expect(error.message).toContain(VARIABLE);
    expect(error.message).not.toContain("localhost");
  });

  it("AC-5 accepts http://localhost:3000 with __DEV__", () => {
    expect(buildApiUrl("http://localhost:3000", true)).toBe(
      "http://localhost:3000/v1",
    );
  });

  it("reads EXPO_PUBLIC_API_BASE_URL set for the Jest run", () => {
    expect(readApiConfig().apiUrl).toBe("https://api.example.com/v1");
  });
});
