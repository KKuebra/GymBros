import { useTranslation } from "react-i18next";
import type { TrainingGoal } from "@/shared/api";
import { BodyText } from "@/shared/ui";

/** The goals as one text line; "none chosen" when empty. */
export function GoalSummary({
  goals,
}: {
  readonly goals: readonly TrainingGoal[];
}) {
  const { t } = useTranslation();
  if (goals.length === 0)
    return <BodyText tone="secondary">{t("goals.none")}</BodyText>;
  const labels = goals.map((goal) => t(`goals.label.${goal}`)).join(", ");
  return (
    <BodyText tone="secondary">
      {t("goals.summary", { goals: labels })}
    </BodyText>
  );
}
