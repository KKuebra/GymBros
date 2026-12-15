import { postDayOf } from "../domain/post-day";

describe("postDayOf", () => {
  it("uses the Berlin calendar day in winter (UTC+1)", () => {
    expect(postDayOf(new Date("2026-12-15T22:59:59Z"))).toBe("2026-12-15");
    expect(postDayOf(new Date("2026-12-15T23:00:00Z"))).toBe("2026-12-16");
  });

  it("uses the Berlin calendar day in summer (UTC+2)", () => {
    expect(postDayOf(new Date("2026-06-30T21:59:59Z"))).toBe("2026-06-30");
    expect(postDayOf(new Date("2026-06-30T22:00:00Z"))).toBe("2026-07-01");
  });
});
