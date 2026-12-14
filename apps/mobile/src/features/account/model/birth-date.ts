const GERMAN_DATE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

const pad = (value: string): string => value.padStart(2, "0");

/** Converts "TT.MM.JJJJ" to the API format "YYYY-MM-DD"; undefined when malformed. */
export function toIsoBirthDate(input: string): string | undefined {
  const match = GERMAN_DATE.exec(input.trim());
  if (match === null) return undefined;
  const [, day = "", month = "", year = ""] = match;
  const iso = `${year}-${pad(month)}-${pad(day)}`;
  // Rejects impossible dates such as 31.02.: the parsed date must round-trip.
  const parsed = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== iso
    ? undefined
    : iso;
}
