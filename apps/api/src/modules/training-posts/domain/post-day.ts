/** `YYYY-MM-DD` of `instant` on the calendar of `timeZone`; the unit of the day lock. */
export function postDayOf(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}
