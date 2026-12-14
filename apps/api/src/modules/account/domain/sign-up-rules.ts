import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { FieldError } from "@gymbro/shared";

const MINIMUM_AGE_YEARS = 18;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `YYYY-MM-DD` of `instant` in Europe/Berlin (German users decide the 18+ day). */
export function berlinToday(instant: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(
    instant,
  );
}

function parseIsoDate(
  value: string,
): { year: number; month: number; day: number } | undefined {
  const match = ISO_DATE.exec(value);
  if (!match) return undefined;
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];
  const calendar = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    calendar.getUTCFullYear() === year &&
    calendar.getUTCMonth() === month - 1 &&
    calendar.getUTCDate() === day;
  return isRealDate ? { year, month, day } : undefined;
}

/** Error code for the birth date, or `undefined` when it is valid and 18+ (exactly 18 today passes). */
export function checkBirthDate(
  birthDate: string,
  today: string,
): FieldError["code"] | undefined {
  const birth = parseIsoDate(birthDate);
  const now = parseIsoDate(today);
  if (!birth || !now || birthDate > today) return "INVALID_DATE";
  // ISO dates compare as text; the 18th birthday is the same month/day 18 years later.
  const eighteenthBirthday = `${String(birth.year + MINIMUM_AGE_YEARS).padStart(4, "0")}-${String(birth.month).padStart(2, "0")}-${String(birth.day).padStart(2, "0")}`;
  return eighteenthBirthday <= today ? undefined : "UNDERAGE";
}

/** Error code for the accepted terms version, or `undefined` when it is current. */
export function checkTermsVersion(
  version: string,
): FieldError["code"] | undefined {
  if (version === CURRENT_TERMS_VERSION) return undefined;
  return version.trim() === ""
    ? "TERMS_NOT_ACCEPTED"
    : "TERMS_VERSION_OUTDATED";
}

export interface SignUpFacts {
  readonly birthDate: string;
  readonly acceptedTermsVersion: string;
  readonly today: string;
}

/** All business-rule errors of a sign-up (format rules live in the DTO). */
export function checkSignUpRules(facts: SignUpFacts): FieldError[] {
  const errors: FieldError[] = [];
  const birthDateCode = checkBirthDate(facts.birthDate, facts.today);
  if (birthDateCode) errors.push({ field: "birthDate", code: birthDateCode });
  const termsCode = checkTermsVersion(facts.acceptedTermsVersion);
  if (termsCode)
    errors.push({ field: "acceptedTermsVersion", code: termsCode });
  return errors;
}
