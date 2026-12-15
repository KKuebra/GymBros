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

/** Age limit of the app; the date picker offers nothing younger. */
export const MINIMUM_AGE_YEARS = 18;
const EARLIEST_BIRTH_YEAR = 1900;

/** The latest date of birth of an adult, i.e. the same day 18 years ago. */
export function latestAdultBirthDate(today: Date): Date {
  return new Date(
    today.getFullYear() - MINIMUM_AGE_YEARS,
    today.getMonth(),
    today.getDate(),
  );
}

export function earliestBirthDate(): Date {
  return new Date(EARLIEST_BIRTH_YEAR, 0, 1);
}

/** API format "YYYY-MM-DD" from the picked calendar day (local time, no UTC shift). */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Display format "TT.MM.JJJJ". */
export function formatGermanDate(date: Date): string {
  const [year, month, day] = toIsoDate(date).split("-");
  return `${day}.${month}.${year}`;
}
