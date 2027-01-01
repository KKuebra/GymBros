import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { SportLevel } from "@/shared/api";
import { BodyText } from "@/shared/ui";
import { assessmentTitle } from "../model/catalogue";

/** Level per sport as text, e.g. "Bodybuilding / Muskelaufbau: Anfänger". */
export function LevelSummary({
  ratings,
}: {
  readonly ratings: readonly SportLevel[];
}) {
  const { t } = useTranslation();
  return (
    <View>
      {ratings.map(({ sportId, disciplineId, level }) => (
        <BodyText key={`${sportId}/${disciplineId ?? ""}`} tone="secondary">
          {t("levels.summary", {
            sport: assessmentTitle(sportId, disciplineId),
            level: t(`levels.level.${level ?? "open"}`),
          })}
        </BodyText>
      ))}
    </View>
  );
}
