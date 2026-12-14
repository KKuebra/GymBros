/** Fitness categories of the level form (fixed display order). */
export const LEVEL_CATEGORIES = [
  "bodybuilding",
  "boxing",
  "cardio",
  "strength",
] as const;
export type LevelCategory = (typeof LEVEL_CATEGORIES)[number];

/** Levels on the ordered scale beginner < intermediate < pro. */
export const LEVELS = ["beginner", "intermediate", "pro"] as const;
export type Level = (typeof LEVELS)[number];

/** Terms version a sign-up must accept (backlog D16). */
export const CURRENT_TERMS_VERSION = "2026-12-draft";

/** RFC 9457 problem details as sent by the API (`application/problem+json`). */
export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance: string;
  readonly code: string;
  readonly errors?: readonly FieldError[];
  readonly correlationId: string;
}

export interface FieldError {
  readonly field: string;
  readonly code: string;
}

export interface Photo {
  readonly mediaId: string;
  readonly thumbPath: string;
  readonly fullPath: string;
}

export interface LevelRating {
  readonly category: LevelCategory;
  readonly level: Level;
}
