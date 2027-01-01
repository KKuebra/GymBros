import type { SportId, TrainingLevel } from "./level-catalogue.js";

/**
 * Terms version every account must accept (backlog D16). Users with another
 * stored version get `termsAcceptanceRequired: true` from `GET /v1/me`.
 */
export const CURRENT_TERMS_VERSION = "2027-01";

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

/** Level of one person in one sport (and discipline); `null` = level still open. */
export interface SportLevel {
  readonly sportId: SportId;
  readonly disciplineId: string | null;
  readonly level: TrainingLevel | null;
}
