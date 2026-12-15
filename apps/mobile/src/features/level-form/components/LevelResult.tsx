import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { LevelAssessment } from "@/shared/api";
import { color, radius, space } from "@/shared/theme";
import { BodyText, Heading } from "@/shared/ui";
import { assessmentTitle } from "../model/catalogue";

/** The result for one sport (and discipline); an open level is shown as such. */
export function LevelResult({
  assessment,
}: {
  readonly assessment: LevelAssessment;
}) {
  const { t } = useTranslation();
  const key = assessment.level ?? "open";
  return (
    <View style={styles.card}>
      <BodyText tone="secondary">
        {assessmentTitle(assessment.sportId, assessment.disciplineId)}
      </BodyText>
      <Heading level={2}>{t(`levels.level.${key}`)}</Heading>
      <BodyText tone="secondary">{t(`levels.description.${key}`)}</BodyText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space[1],
    padding: space[4],
    borderRadius: radius.m,
    borderWidth: 2,
    borderColor: color.accent.default,
    backgroundColor: color.surface.default,
  },
});
