import { SPORT_IDS, SPORTS } from "@gymbro/shared";
import type {
  FieldError,
  ProfileDetails,
  SeekingFocus,
  SportId,
} from "@gymbro/shared";
import { findDisciplineErrors } from "../../../common/validation/sport-discipline";

/** Stored row of "Suche Partner für"; `disciplineId` is `''` for "all disciplines". */
export interface SeekingFocusRow {
  readonly sportId: string;
  readonly disciplineId: string;
}

export interface ProfileDetailsRow {
  readonly strengthText: string | null;
  readonly seekingText: string | null;
  readonly seekingFocus: readonly SeekingFocusRow[];
}

function disciplineIndex(
  sportId: SportId,
  disciplineId: string | null,
): number {
  const disciplines = SPORTS.find((sport) => sport.id === sportId)?.disciplines;
  return disciplines?.findIndex((d) => d.id === disciplineId) ?? -1;
}

function toFocus(row: SeekingFocusRow): SeekingFocus[] {
  const sportId = SPORT_IDS.find((id) => id === row.sportId);
  if (!sportId) return [];
  return [
    {
      sportId,
      disciplineId: row.disciplineId === "" ? null : row.disciplineId,
    },
  ];
}

/** Orders by the questionnaire's sport order, then by discipline order. */
export function sortSeekingFocus(
  focus: readonly SeekingFocus[],
): SeekingFocus[] {
  return [...focus].sort(
    (a, b) =>
      SPORT_IDS.indexOf(a.sportId) - SPORT_IDS.indexOf(b.sportId) ||
      disciplineIndex(a.sportId, a.disciplineId) -
        disciplineIndex(b.sportId, b.disciplineId),
  );
}

/** Narrows the stored profile texts and focus rows to the contract. */
export function toProfileDetails(row: ProfileDetailsRow): ProfileDetails {
  return {
    strengthText: row.strengthText,
    seekingText: row.seekingText,
    seekingFocus: sortSeekingFocus(row.seekingFocus.flatMap(toFocus)),
  };
}

/** Checks each entry against the catalogue and rejects the same entry twice. */
export function findSeekingFocusErrors(
  focus: readonly SeekingFocus[],
): FieldError[] {
  const seen = new Set<string>();
  return focus.flatMap((entry, index) => {
    const field = `seekingFocus[${index}].disciplineId`;
    const errors = findDisciplineErrors(
      entry.sportId,
      entry.disciplineId,
      field,
    );
    const key = `${entry.sportId}/${entry.disciplineId ?? ""}`;
    const duplicate = seen.has(key);
    seen.add(key);
    return duplicate
      ? [...errors, { field: `seekingFocus[${index}]`, code: "DUPLICATE" }]
      : errors;
  });
}
