import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { Rating } from "@/shared/api";
import { BodyText } from "@/shared/ui";

/** Rated sports with their level as text, e.g. "Boxen: Fortgeschritten". */
export function LevelSummary({
  ratings,
}: {
  readonly ratings: readonly Rating[];
}) {
  const { t } = useTranslation();
  return (
    <View>
      {ratings.map(({ category, level }) => (
        <BodyText key={category} tone="secondary">
          {t("levels.summary", {
            category: t(`levels.category.${category}`),
            level: t(`levels.level.${level}`),
          })}
        </BodyText>
      ))}
    </View>
  );
}
