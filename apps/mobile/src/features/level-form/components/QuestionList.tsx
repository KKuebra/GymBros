import { useTranslation } from "react-i18next";
import type { AnswerChoice, Sport } from "@/shared/api";
import { BodyText } from "@/shared/ui";
import type { Draft } from "../model/draft";
import { findDiscipline, questionsFor } from "../model/catalogue";
import { QuestionSelect } from "./QuestionSelect";

type QuestionListProps = {
  readonly sport: Sport;
  readonly draft: Draft;
  readonly onAnswer: (index: number, choice: AnswerChoice) => void;
  readonly onFollowUp: (choice: AnswerChoice) => void;
};

/** The three regular questions and, once the API asked for it, the follow-up question. */
export function QuestionList({
  sport,
  draft,
  onAnswer,
  onFollowUp,
}: QuestionListProps) {
  const { t } = useTranslation();
  const discipline = findDiscipline(sport, draft.disciplineId);
  return (
    <>
      {questionsFor(sport, discipline).map((question, index) => (
        <QuestionSelect
          key={question.id}
          question={question}
          selected={draft.answers[index]}
          onSelect={(choice) => onAnswer(index, choice)}
        />
      ))}
      {draft.followUpAsked && (
        <>
          <BodyText tone="secondary">{t("levels.followUpNote")}</BodyText>
          <QuestionSelect
            question={sport.extra}
            selected={draft.followUp}
            onSelect={onFollowUp}
          />
        </>
      )}
    </>
  );
}
