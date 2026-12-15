import type { TFunction } from "i18next";
import type { DeckFilter } from "../api/deck-filter.api";

/** Readable pieces of a filter: sport with level range, then the goals. */
export function describeFilter(filter: DeckFilter, t: TFunction): string[] {
  const { category, levelFrom, levelTo, goals } = filter;
  const sport =
    category === null || levelFrom === null || levelTo === null
      ? []
      : [
          t(`levels.category.${category}`),
          levelFrom === levelTo
            ? t("swipe.filter.levelSingle", {
                level: t(`levels.level.${levelFrom}`),
              })
            : t("swipe.filter.levelRange", {
                from: t(`levels.level.${levelFrom}`),
                to: t(`levels.level.${levelTo}`),
              }),
        ];
  const goalLabels = goals.map((goal) => t(`goals.label.${goal}`));
  return [...sport, ...goalLabels];
}
