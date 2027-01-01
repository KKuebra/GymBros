const TIME_ZONE = "Europe/Berlin";
const LOCALE = "de-DE";

/** Clock time of a post in Berlin time, e.g. "14:32". */
export function postTimeOf(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleTimeString(LOCALE, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });
}

/** Calendar day of a `YYYY-MM-DD` string, e.g. "15.12.2026". */
export function postDayLabel(day: string): string {
  const [year, month, date] = day.split("-");
  return `${date}.${month}.${year}`;
}
