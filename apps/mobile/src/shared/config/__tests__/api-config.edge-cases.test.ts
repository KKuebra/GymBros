// Tester edge cases for the API config (GB-002, FR-5, FR-6, FR-7, NFR-2).
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { URL as NodeURL } from "node:url";
import { buildApiUrl } from "../api-config";

const VARIABLE = "EXPO_PUBLIC_API_BASE_URL";
const srcRoot = resolve(__dirname, "../../..");

function messageOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    if (error instanceof Error) return error.message;
  }
  return "<did not throw>";
}

describe("api config edge cases", () => {
  it.each([
    ["  https://api.example.com  ", "https://api.example.com/v1"],
    ["https://api.example.com///", "https://api.example.com/v1"],
    ["https://example.com/gymbro/", "https://example.com/gymbro/v1"],
    ["https://api.example.com:8443", "https://api.example.com:8443/v1"],
  ])("FR-6 builds the API URL from %p", (baseUrl, expected) => {
    expect(buildApiUrl(baseUrl, false)).toBe(expected);
  });

  // FR-7: "not parseable as a URL" is invalid. Each value is rejected by the
  // WHATWG URL parser (empty host, non-numeric or out-of-range port, forbidden
  // host code point), so the app must fail at start, not at the first request.
  const UNPARSEABLE = [
    "https://:3000",
    "https://api.example.com:abc",
    "https://api.example.com:99999",
    "https://exa<mple.com",
  ];

  it.each(UNPARSEABLE)("test data: %p is rejected by the WHATWG URL parser", (value) => {
    expect(() => new NodeURL(value)).toThrow();
  });

  it.each(UNPARSEABLE)("FR-7 rejects the unparseable URL %p at start", (baseUrl) => {
    expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
  });

  // Round 2: host forms the WHATWG parser rejects (IPv4 octet out of range,
  // too many IPv4 parts, malformed IPv6). FR-7: "not parseable as a URL" is invalid.
  const UNPARSEABLE_HOSTS = [
    "https://256.1.1.1",
    "https://999.1.1.1",
    "https://1.2.3.4.5",
    "https://[:]",
    "https://[1:2:3]",
  ];

  it.each(UNPARSEABLE_HOSTS)("test data: host %p is rejected by the WHATWG URL parser", (value) => {
    expect(() => new NodeURL(value)).toThrow();
  });

  it.each(UNPARSEABLE_HOSTS)("FR-7 rejects the unparseable host %p at start", (baseUrl) => {
    expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
  });

  // Round 3: hosts the WHATWG parser still rejects after the round-2 fix.
  // IPv4 parts follow the WHATWG number rules: a leading "0" means octal (08, 09
  // fail), "0x" means hex (so "0x10" is a numeric last label and the host must
  // be IPv4); the IPv4 tail of an IPv6 address forbids leading zeros; "xn--"
  // labels are rejected (FR-7 allows a strict host subset, no IDNA validation).
  const UNPARSEABLE_HOSTS_ROUND_3 = [
    "https://09.1.1.1",
    "https://08.0.0.1",
    "https://[::01.2.3.4]",
    "https://a.0x10",
    "https://xn--a.com",
    "https://xn--",
  ];

  it.each(UNPARSEABLE_HOSTS_ROUND_3)(
    "test data: host %p is rejected by the WHATWG URL parser",
    (value) => {
      expect(() => new NodeURL(value)).toThrow();
    },
  );

  it.each(UNPARSEABLE_HOSTS_ROUND_3)(
    "FR-7 rejects the unparseable host %p at start (round 3)",
    (baseUrl) => {
      expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
    },
  );

  // Strict subset: stricter than WHATWG, which reads "010.1.1.1" as 8.1.1.1 and
  // accepts valid Punycode labels. Both are rejected on purpose.
  it.each(["https://010.1.1.1", "https://api.xn--bcher-kva.example.com"])(
    "FR-7 rejects the host outside the strict subset %p",
    (baseUrl) => {
      expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
    },
  );

  // Valid base URLs must keep working (no false rejection by the stricter pattern).
  it.each([
    ["https://[::1]:3000", "https://[::1]:3000/v1"],
    ["https://192.168.0.1:3000", "https://192.168.0.1:3000/v1"],
    ["HTTPS://API.EXAMPLE.COM", "HTTPS://API.EXAMPLE.COM/v1"],
    ["https://api.example.com:65535/", "https://api.example.com:65535/v1"],
    ["https://[::ffff:192.0.2.1]", "https://[::ffff:192.0.2.1]/v1"],
    ["https://[1:2:3:4:5:6:7::]", "https://[1:2:3:4:5:6:7::]/v1"],
    ["https://[1:2:3:4:5:6:192.0.2.1]", "https://[1:2:3:4:5:6:192.0.2.1]/v1"],
    ["https://api.example.com./", "https://api.example.com./v1"],
  ])("FR-6 accepts the valid base URL %p", (baseUrl, expected) => {
    expect(buildApiUrl(baseUrl, false)).toBe(expected);
  });

  it.each(["https://api.example.com:0", "https://api.example.com:65536"])(
    "FR-7 rejects the port boundary %p",
    (baseUrl) => {
      expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
    },
  );

  it("FR-7 rejects http with __DEV__ = false even with a valid host and port", () => {
    expect(messageOf(() => buildApiUrl("http://192.168.0.1:3000", false))).toContain(VARIABLE);
  });

  it.each([
    ["credentials", "https://user:s3cr3t@api.example.com", "s3cr3t"],
    ["query", "https://api.example.com/?token=abc123", "abc123"],
    ["http in production", "http://api.example.com", "api.example.com"],
  ])("FR-7 rejects %s without leaking the value", (_case, baseUrl, secret) => {
    const message = messageOf(() => buildApiUrl(baseUrl, false));

    expect(message).toContain(VARIABLE);
    expect(message).not.toContain(secret);
  });

  it("FR-5 reads process.env only in src/shared/config", () => {
    const readers = readdirSync(srcRoot, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.tsx?$/.test(file) && !file.includes("__tests__"))
      .filter((file) =>
        readFileSync(join(srcRoot, file), "utf8").includes("process.env"),
      )
      .map((file) => relative(srcRoot, join(srcRoot, file)));

    expect(readers).toEqual(["shared/config/api-config.ts"]);
  });
});
