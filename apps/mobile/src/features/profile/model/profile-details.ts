import { assessmentTitle } from "@/features/level-form";
import type { ProfileDetails, SeekingFocus } from "@/shared/api";

/** Editable state of the optional profile texts; blank strings mean "not set". */
export type DetailsDraft = {
  readonly strengthText: string;
  readonly seekingText: string;
  readonly seekingFocus: readonly SeekingFocus[];
};

export type DetailsPatch = {
  readonly strengthText: string | null;
  readonly seekingText: string | null;
  readonly seekingFocus: readonly SeekingFocus[];
};

export const EMPTY_DRAFT: DetailsDraft = {
  strengthText: "",
  seekingText: "",
  seekingFocus: [],
};

export function draftFromProfile(
  details: ProfileDetails | null | undefined,
): DetailsDraft {
  if (details === null || details === undefined) return EMPTY_DRAFT;
  return {
    strengthText: details.strengthText ?? "",
    seekingText: details.seekingText ?? "",
    seekingFocus: details.seekingFocus,
  };
}

const blankToNull = (text: string): string | null => {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed;
};

/** The request body part: trimmed texts, a blank text clears the stored one. */
export function patchFromDraft(draft: DetailsDraft): DetailsPatch {
  return {
    strengthText: blankToNull(draft.strengthText),
    seekingText: blankToNull(draft.seekingText),
    seekingFocus: draft.seekingFocus,
  };
}

/** Whether anything is filled in (nothing to send for a new profile otherwise). */
export function hasDraftContent(draft: DetailsDraft): boolean {
  const patch = patchFromDraft(draft);
  return (
    patch.strengthText !== null ||
    patch.seekingText !== null ||
    patch.seekingFocus.length > 0
  );
}

const isSame = (a: SeekingFocus, b: SeekingFocus): boolean =>
  a.sportId === b.sportId && a.disciplineId === b.disciplineId;

export function isFocusSelected(
  focus: readonly SeekingFocus[],
  entry: SeekingFocus,
): boolean {
  return focus.some((candidate) => isSame(candidate, entry));
}

/**
 * Toggles one entry. "All disciplines" of a sport and its single disciplines exclude each
 * other, so the list never says the same thing twice.
 */
export function toggleFocus(
  focus: readonly SeekingFocus[],
  entry: SeekingFocus,
): SeekingFocus[] {
  if (isFocusSelected(focus, entry))
    return focus.filter((candidate) => !isSame(candidate, entry));
  const conflicts = (candidate: SeekingFocus): boolean =>
    candidate.sportId === entry.sportId &&
    (entry.disciplineId === null || candidate.disciplineId === null);
  return [...focus.filter((candidate) => !conflicts(candidate)), entry];
}

/** "Kampfsport · Boxen, HYROX" */
export function describeFocus(focus: readonly SeekingFocus[]): string {
  return focus
    .map(({ sportId, disciplineId }) => assessmentTitle(sportId, disciplineId))
    .join(", ");
}

/** Whether a profile (or card) has anything to show besides the name. */
export function hasProfileDetails(details: ProfileDetails): boolean {
  return (
    details.strengthText !== null ||
    details.seekingText !== null ||
    details.seekingFocus.length > 0
  );
}
