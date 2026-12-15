import { useTranslation } from "react-i18next";
import { SKIP_ANSWER_ID } from "@/shared/api";
import type { AnswerChoice, LevelQuestion } from "@/shared/api";
import { SelectField } from "@/shared/ui";

type QuestionSelectProps = {
  readonly question: LevelQuestion;
  readonly selected: AnswerChoice | undefined;
  readonly onSelect: (choice: AnswerChoice) => void;
};

/** One questionnaire question as a dropdown; the last entry is "Trifft auf mein Training nicht zu". */
export function QuestionSelect({
  question,
  selected,
  onSelect,
}: QuestionSelectProps) {
  const { t } = useTranslation();
  const options = [
    ...question.options.map(({ id, label }) => ({ value: id, label })),
    { value: SKIP_ANSWER_ID, label: t("levels.skip") },
  ];
  return (
    <SelectField
      label={question.prompt}
      placeholder={t("levels.placeholder")}
      cancelLabel={t("levels.cancel")}
      options={options}
      selected={selected}
      onSelect={onSelect}
    />
  );
}
