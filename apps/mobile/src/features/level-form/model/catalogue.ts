import { SPORTS } from "@/shared/api";
import type { Discipline, LevelQuestion, Sport, SportId } from "@/shared/api";

export function findSport(sportId: SportId | undefined): Sport | undefined {
  return SPORTS.find((sport) => sport.id === sportId);
}

export function findDiscipline(
  sport: Sport | undefined,
  disciplineId: string | undefined,
): Discipline | undefined {
  return sport?.disciplines?.find((d) => d.id === disciplineId);
}

/** The three regular questions; a discipline may bring its own set (martial arts). */
export function questionsFor(
  sport: Sport,
  discipline: Discipline | undefined,
): readonly LevelQuestion[] {
  return discipline?.questions ?? sport.questions;
}

/** "Boxen" for Kampfsport + boxing, otherwise the sport label. */
export function assessmentTitle(
  sportId: SportId,
  disciplineId: string | null,
): string {
  const sport = findSport(sportId);
  const discipline = findDiscipline(sport, disciplineId ?? undefined);
  if (!sport) return sportId;
  return discipline ? `${sport.label} · ${discipline.label}` : sport.label;
}
