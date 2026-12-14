// Tester test (GB-002, round 5): FR-7 requires the app to reject an invalid base
// URL at start, i.e. when the providers module is loaded, not at the first request.
import type { ApiConfig } from "@/shared/config";

const VARIABLE = "EXPO_PUBLIC_API_BASE_URL";

type ProvidersModule = { readonly apiConfig: ApiConfig };

function loadProvidersWith(baseUrl: string | undefined): ProvidersModule {
  let loaded: ProvidersModule | undefined;
  jest.isolateModules(() => {
    if (baseUrl === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
    else process.env.EXPO_PUBLIC_API_BASE_URL = baseUrl;
    loaded = jest.requireActual<ProvidersModule>("../AppProviders");
  });
  if (loaded === undefined) throw new Error("Module was not loaded.");
  return loaded;
}

describe("AppProviders start-up check", () => {
  const original = process.env.EXPO_PUBLIC_API_BASE_URL;

  afterEach(() => {
    // Assigning undefined would store the string "undefined" (review note).
    if (original === undefined) delete process.env.EXPO_PUBLIC_API_BASE_URL;
    else process.env.EXPO_PUBLIC_API_BASE_URL = original;
    jest.restoreAllMocks();
  });

  it("NFR-3 logs nothing about the rejected value when the start-up check fails", () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map(
      (level) => jest.spyOn(console, level).mockImplementation(() => undefined),
    );

    expect(() => loadProvidersWith("ftp://secret-host.example.com")).toThrow(
      VARIABLE,
    );
    const logged = JSON.stringify(spies.flatMap((spy) => spy.mock.calls));
    expect(logged).not.toContain("secret-host");
  });

  it.each([
    undefined,
    "",
    "not a url",
    "ftp://api.example.com",
    "https://a..b",
  ])("FR-7 fails at module load when the variable is %p", (baseUrl) => {
    expect(() => loadProvidersWith(baseUrl)).toThrow(VARIABLE);
  });

  it("FR-7 loads the module and exposes the API URL for a valid variable", () => {
    const { apiConfig } = loadProvidersWith("https://staging.example.com/");

    expect(apiConfig.apiUrl).toBe("https://staging.example.com/v1");
  });
});
