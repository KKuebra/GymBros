import type { SportId, SportLevel } from "@/shared/api";
import { assessmentTitle, findDiscipline, findSport } from "./catalogue";

/** Sport category; its colour is a small dot next to the sport (styleguide §12.1). */
export type SportCategory =
  "kampf" | "ausdauer" | "kraft" | "func" | "cali" | "fit";

/** How a sport (or a discipline of it) is shown on cards, chips and in profiles. */
export type SportDisplay = {
  readonly emoji: string;
  /** Short name for cards, chips and tiles ("HYROX", "Boxen"). */
  readonly shortName: string;
  /** Full name for profile detail and filter sheet ("Kampfsport · Boxen"). */
  readonly fullName: string;
  readonly category: SportCategory;
};

type SportLook = Omit<SportDisplay, "fullName">;

const SPORT_LOOK: Record<SportId, SportLook> = {
  fitness: { emoji: "🎽", shortName: "Fitness", category: "fit" },
  bodybuilding: { emoji: "💪", shortName: "Bodybuilding", category: "kraft" },
  powerlifting: { emoji: "🏋️", shortName: "Powerlifting", category: "kraft" },
  crossfit: { emoji: "🔥", shortName: "CrossFit", category: "func" },
  hyrox: { emoji: "🏁", shortName: "HYROX", category: "func" },
  martial: { emoji: "🥊", shortName: "Kampfsport", category: "kampf" },
  calisthenics: { emoji: "🤸", shortName: "Calisthenics", category: "cali" },
  endurance: { emoji: "🏃", shortName: "Ausdauer", category: "ausdauer" },
};

/** Disciplines whose emoji differs from their sport's; the rest keep the sport emoji. */
const DISCIPLINE_EMOJI: Readonly<Record<string, string>> = {
  bjj: "🥋",
  judo: "🥋",
  karate: "🥋",
  taekwondo: "🥋",
  wrestling: "🤼",
  cycling: "🚴",
  rowing: "🚣",
  swimming: "🏊",
};

/** Emoji, short and full name and category of a sport or one of its disciplines. */
export function sportDisplay(
  sportId: SportId,
  disciplineId: string | null,
): SportDisplay {
  const look = SPORT_LOOK[sportId];
  const fullName = assessmentTitle(sportId, disciplineId);
  const discipline = findDiscipline(
    findSport(sportId),
    disciplineId ?? undefined,
  );
  if (discipline === undefined) return { ...look, fullName };
  return {
    ...look,
    emoji: DISCIPLINE_EMOJI[discipline.id] ?? look.emoji,
    shortName: discipline.label,
    fullName,
  };
}

/** i18n key of a level word: `levels.short.*` on cards and chips, `levels.level.*` in full. */
export function levelKey(
  level: SportLevel["level"],
  length: "short" | "full",
): string {
  const group = length === "short" ? "levels.short" : "levels.level";
  return `${group}.${level ?? "open"}`;
}
