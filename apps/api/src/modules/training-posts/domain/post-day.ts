/** The community day is the calendar day in this time zone (team default). */
export const POST_DAY_TIME_ZONE = "Europe/Berlin";

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: POST_DAY_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** `YYYY-MM-DD` of `instant` on the Berlin calendar; the unit of the day lock. */
export function postDayOf(instant: Date): string {
  return dayFormat.format(instant);
}
