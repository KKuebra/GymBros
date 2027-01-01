import { postDayOf } from "../domain/post-day";

const BERLIN = "Europe/Berlin";
const BANGKOK = "Asia/Bangkok";

describe("postDayOf", () => {
  it.each([
    ["2026-12-15T22:59:59Z", "2026-12-15"],
    ["2026-12-15T23:00:00Z", "2026-12-16"],
  ])(
    "uses the Berlin calendar day in winter (UTC+1): %s is %s (AC-9)",
    (instant, day) => {
      expect(postDayOf(new Date(instant), BERLIN)).toBe(day);
    },
  );

  it.each([
    ["2026-06-30T21:59:59Z", "2026-06-30"],
    ["2026-06-30T22:00:00Z", "2026-07-01"],
  ])(
    "uses the Berlin calendar day in summer (UTC+2): %s is %s (AC-9)",
    (instant, day) => {
      expect(postDayOf(new Date(instant), BERLIN)).toBe(day);
    },
  );

  it.each([
    // AC-1 and AC-2: one instant, two calendar days.
    ["2027-01-15T18:30:00Z", BANGKOK, "2027-01-16"],
    ["2027-01-15T18:30:00Z", BERLIN, "2027-01-15"],
    // AC-3: Berlin in summer and winter, Bangkok around midnight.
    ["2027-07-01T22:30:00Z", BERLIN, "2027-07-02"],
    ["2027-12-31T22:30:00Z", BERLIN, "2027-12-31"],
    ["2027-07-01T16:59:00Z", BANGKOK, "2027-07-01"],
    ["2027-07-01T17:00:00Z", BANGKOK, "2027-07-02"],
  ])("puts %s in %s on %s (AC-1 to AC-3)", (instant, timeZone, day) => {
    expect(postDayOf(new Date(instant), timeZone)).toBe(day);
  });

  it.each([
    // Clocks go forward on 2027-03-28 (23-hour day).
    ["2027-03-27T22:59:59Z", "2027-03-27", "last second before"],
    ["2027-03-27T23:30:00Z", "2027-03-28", "00:30 local"],
    ["2027-03-28T01:30:00Z", "2027-03-28", "03:30 local"],
    ["2027-03-28T22:00:00Z", "2027-03-29", "next midnight"],
    // Clocks go back on 2027-10-31 (25-hour day).
    ["2027-10-30T21:59:59Z", "2027-10-30", "last second before"],
    ["2027-10-30T22:30:00Z", "2027-10-31", "00:30 local"],
    ["2027-10-31T02:30:00Z", "2027-10-31", "03:30 local"],
    ["2027-10-31T23:00:00Z", "2027-11-01", "next midnight"],
  ])(
    "neither skips nor doubles a day around a Berlin DST change: %s is %s (%s)",
    (instant, day) => {
      expect(postDayOf(new Date(instant), BERLIN)).toBe(day);
    },
  );
});
