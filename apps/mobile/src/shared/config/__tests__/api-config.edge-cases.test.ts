// Tester edge cases for the API config (GB-002, FR-5, FR-6, FR-7, NFR-2).
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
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

  // FR-7: each value is outside the strict subset (empty host, non-numeric or
  // out-of-range port, forbidden host code point), so the app must fail at
  // start, not at the first request. The subset is defined by FR-7, not by the
  // WHATWG parser, whose verdict differs between Node versions.
  const UNPARSEABLE = [
    "https://:3000",
    "https://api.example.com:abc",
    "https://api.example.com:99999",
    "https://exa<mple.com",
  ];

  it.each(UNPARSEABLE)(
    "FR-7 rejects the unparseable URL %p at start",
    (baseUrl) => {
      expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
    },
  );

  // Round 2: host forms outside FR-7 (IPv4 octet out of range, too many IPv4
  // parts, malformed IPv6).
  const UNPARSEABLE_HOSTS = [
    "https://256.1.1.1",
    "https://999.1.1.1",
    "https://1.2.3.4.5",
    "https://[:]",
    "https://[1:2:3]",
  ];

  it.each(UNPARSEABLE_HOSTS)(
    "FR-7 rejects the unparseable host %p at start",
    (baseUrl) => {
      expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
    },
  );

  // Round 3: no leading zeros in IPv4 parts (08, 09), a "0x" last label reads as
  // IPv4, the IPv4 tail of an IPv6 address forbids leading zeros, and "xn--"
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

  // FR-7.3 (2026-12-11): port is decimal 1–65535, so 0 and 65536 are rejected.
  it.each(["https://api.example.com:0", "https://api.example.com:65536"])(
    "FR-7 rejects the port boundary %p",
    (baseUrl) => {
      expect(messageOf(() => buildApiUrl(baseUrl, true))).toContain(VARIABLE);
    },
  );

  // Round 4: cases derived from the narrowed FR-7 (strict host subset).
  const OUTSIDE_STRICT_SUBSET = [
    // DNS host name: ASCII letters, digits, hyphens; no IDNA / Punycode.
    "https://bücher.de",
    "https://XN--bcher-kva.de",
    "https://api.Xn--bcher-kva.de",
    "https://a_b.com",
    "https://a..b",
    "https://.a.com",
    // Last label looks like a number → host is read as IPv4.
    "https://a.0x",
    "https://a.0X1F",
    "https://a.123",
    "https://1.2.3",
    "https://0x7f.0.0.1",
    "https://1.2.3.0x1",
    // IPv4: exactly four decimal parts 0–255, no leading zeros.
    "https://01.2.3.4",
    "https://1.2.3.04",
    "https://00.0.0.0",
    // IPv6 in RFC 4291 text form.
    "https://[1::2::3]",
    "https://[12345::]",
    "https://[g::]",
    "https://[:1::]",
    "https://[1:2:3:4:5:6:7:8:9]",
    "https://[1:2:3:4:5:6:7:8::]",
    "https://[1:2:3:4:5:6:7:1.2.3.4]",
    "https://[::1.2.3.256]",
    "https://[::1.2.3]",
    "https://[::1.2.3.04]",
    "https://[::1.2.3.4:5]",
    "https://[1.2.3.4]",
    "https://[fe80::1%25en0]",
    "https://::1",
    // Only scheme, host, port and path are allowed.
    "https://api.example.com/#frag",
    "https://api. example.com",
  ];

  it.each(OUTSIDE_STRICT_SUBSET)(
    "FR-7 rejects %p at start without leaking the value (round 4)",
    (baseUrl) => {
      const message = messageOf(() => buildApiUrl(baseUrl, true));

      expect(message).toContain(VARIABLE);
      expect(message).not.toContain(baseUrl);
    },
  );

  it.each([
    ["https://0.0.0.0", "https://0.0.0.0/v1"],
    ["https://255.255.255.255", "https://255.255.255.255/v1"],
    ["https://10.0.0.1/api", "https://10.0.0.1/api/v1"],
    ["https://[::]", "https://[::]/v1"],
    ["https://[ABCD:EF01::1]", "https://[ABCD:EF01::1]/v1"],
    ["https://[::1.2.3.4]", "https://[::1.2.3.4]/v1"],
    ["https://[1:2:3:4:5:6:7:8]:443", "https://[1:2:3:4:5:6:7:8]:443/v1"],
    ["https://[::1:2:3:4:5:6:7]", "https://[::1:2:3:4:5:6:7]/v1"],
    ["https://a-b.example.com", "https://a-b.example.com/v1"],
    ["https://123.example.com", "https://123.example.com/v1"],
    ["https://a.0xg", "https://a.0xg/v1"],
    ["https://localhost", "https://localhost/v1"],
  ])("FR-7 accepts the valid base URL %p (round 4)", (baseUrl, expected) => {
    expect(buildApiUrl(baseUrl, false)).toBe(expected);
  });

  // Round 5: boundaries and forms not covered before (empty or zero port with
  // leading zeros, "::" standing for no group, empty brackets, double port,
  // upper-case http scheme in production, query without a path).
  it.each([
    "https://api.example.com:",
    "https://api.example.com:00000",
    "https://192.168.0.1:65536",
    "https://[::ffff:192.0.2.1]:0",
    "https://[1::2:3:4:5:6:7:8]",
    "https://[]",
    "https://api.example.com:1:2",
    "https://api.example.com?x=1",
    "https://api.example.com/a b",
    "https://exa%41mple.com",
    "HTTP://api.example.com",
  ])(
    "FR-7 rejects %p in production without leaking the value (round 5)",
    (baseUrl) => {
      const message = messageOf(() => buildApiUrl(baseUrl, false));

      expect(message).toContain(VARIABLE);
      expect(message).not.toContain(baseUrl);
    },
  );

  it.each([
    ["https://api.example.com:1", false, "https://api.example.com:1/v1"],
    ["HTTP://localhost:3000", true, "HTTP://localhost:3000/v1"],
    [
      "https://[::ffff:192.0.2.1]:65535/api/",
      false,
      "https://[::ffff:192.0.2.1]:65535/api/v1",
    ],
    ["\thttps://api.example.com\n", false, "https://api.example.com/v1"],
  ])(
    "FR-7 accepts the valid base URL %p (round 5)",
    (baseUrl, isDev, expected) => {
      expect(buildApiUrl(baseUrl, isDev)).toBe(expected);
    },
  );

  // Round 6: malformed authority markers, non-ASCII digits and invisible code
  // points; none of them is scheme + "://" + host [+ port] [+ path] (FR-7).
  it.each([
    "https:/api.example.com",
    "https:///api.example.com",
    "//api.example.com",
    "api.example.com",
    "https://api.example.com:+443",
    "https://api.example.com:٤٤٣",
    "https://api.example.com​",
    "https://api.exa­mple.com",
  ])(
    "FR-7 rejects %p in production without leaking the value (round 6)",
    (baseUrl) => {
      const message = messageOf(() => buildApiUrl(baseUrl, false));

      expect(message).toContain(VARIABLE);
      expect(message).not.toContain(baseUrl);
    },
  );

  it.each([
    ["https://[::FFFF:1.2.3.4]", false, "https://[::FFFF:1.2.3.4]/v1"],
    ["https://[0001::]", false, "https://[0001::]/v1"],
    ["https://[0:0:0:0:0:0:0:0]", false, "https://[0:0:0:0:0:0:0:0]/v1"],
    ["http://10.0.2.2:3000", true, "http://10.0.2.2:3000/v1"],
    [" https://api.example.com ", false, "https://api.example.com/v1"],
  ])(
    "FR-7 accepts the valid base URL %p (round 6)",
    (baseUrl, isDev, expected) => {
      expect(buildApiUrl(baseUrl, isDev)).toBe(expected);
    },
  );

  it("FR-7 rejects a very long invalid value without hanging (no catastrophic backtracking)", () => {
    const baseUrl = `https://${"a".repeat(200_000)}!`;

    expect(messageOf(() => buildApiUrl(baseUrl, false))).toContain(VARIABLE);
  });

  it("FR-7 rejects http with __DEV__ = false even with a valid host and port", () => {
    expect(
      messageOf(() => buildApiUrl("http://192.168.0.1:3000", false)),
    ).toContain(VARIABLE);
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
