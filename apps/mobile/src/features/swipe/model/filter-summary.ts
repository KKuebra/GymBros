import type { TFunction } from "i18next";
import { SPORTS } from "@/shared/api";
import type { DeckFilter } from "../api/deck-filter.api";

function describeLevelRange(filter: DeckFilter, t: TFunction): string[] {
  const { levelFrom, levelTo } = filter;
  if (levelFrom === null || levelTo === null) return [];
  if (levelFrom === levelTo)
    return [
      t("swipe.filter.levelSingle", { level: t(`levels.level.${levelFrom}`) }),
    ];
  return [
    t("swipe.filter.levelRange", {
      from: t(`levels.level.${levelFrom}`),
      to: t(`levels.level.${levelTo}`),
    }),
  ];
}

/** Readable pieces of a filter: sport with level range, then the goals. */
export function describeFilter(filter: DeckFilter, t: TFunction): string[] {
  const sport = SPORTS.find((candidate) => candidate.id === filter.sportId);
  const sportParts = sport
    ? [sport.label, ...describeLevelRange(filter, t)]
    : [];
  const goalLabels = filter.goals.map((goal) => t(`goals.label.${goal}`));
  return [...sportParts, ...goalLabels];
}
