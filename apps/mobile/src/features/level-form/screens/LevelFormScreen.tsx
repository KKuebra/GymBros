import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import type { SportLevel } from "@/shared/api";
import { errorMessage } from "@/shared/lib";
import {
  BodyText,
  Button,
  ErrorView,
  FormError,
  Heading,
  Screen,
  StateView,
} from "@/shared/ui";
import { LevelResult } from "../components/LevelResult";
import { LevelSummary } from "../components/LevelSummary";
import { QuestionList } from "../components/QuestionList";
import { SportFields } from "../components/SportFields";
import { useAssessments, useLevelForm } from "../hooks/useLevelForm";
import { showsQuestions } from "../model/draft";

type LevelFormScreenProps = { readonly mode: "onboarding" | "edit" };

export function LevelFormScreen({ mode }: LevelFormScreenProps) {
  const { t } = useTranslation();
  const stored = useAssessments();
  const form = useLevelForm();

  if (stored.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (stored.isError)
    return (
      <ErrorView error={stored.error} onRetry={() => void stored.refetch()} />
    );

  const { draft, sport, submit } = form;
  const assessments = stored.data.assessments;
  return (
    <Screen>
      <Heading>{t("levels.title")}</Heading>
      <BodyText tone="secondary">{t("levels.intro")}</BodyText>
      <AssessedList assessments={assessments} />
      <SportFields
        sport={sport}
        disciplineId={draft.disciplineId}
        onSportChange={form.chooseSport}
        onDisciplineChange={form.chooseDiscipline}
      />
      {sport && showsQuestions(draft, sport) && (
        <QuestionList
          sport={sport}
          draft={draft}
          onAnswer={form.chooseAnswer}
          onFollowUp={form.chooseFollowUp}
        />
      )}
      {submit.isError && <FormError message={errorMessage(submit.error, t)} />}
      <Actions form={form} canLeave={assessments.length > 0} mode={mode} />
    </Screen>
  );
}

function AssessedList({
  assessments,
}: {
  readonly assessments: readonly SportLevel[];
}) {
  const { t } = useTranslation();
  if (assessments.length === 0) return null;
  return (
    <>
      <Heading level={2}>{t("levels.assessedTitle")}</Heading>
      <LevelSummary ratings={assessments} />
    </>
  );
}

type ActionsProps = {
  readonly form: ReturnType<typeof useLevelForm>;
  readonly canLeave: boolean;
  readonly mode: LevelFormScreenProps["mode"];
};

/** Submit or, once a result is shown, "another sport"; leave once something is stored. */
function Actions({ form, canLeave, mode }: ActionsProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const leave = () => (mode === "edit" ? router.back() : router.replace("/"));
  return (
    <>
      {form.result ? (
        <>
          <LevelResult assessment={form.result} />
          <Button
            label={t("levels.addAnother")}
            variant="secondary"
            onPress={form.startAnother}
          />
        </>
      ) : (
        <Button
          label={t("levels.submit")}
          loading={form.submit.isPending}
          disabled={!form.canSubmit}
          onPress={form.submitDraft}
        />
      )}
      {canLeave && (
        <Button
          label={t(mode === "edit" ? "levels.done" : "common.continue")}
          onPress={leave}
        />
      )}
    </>
  );
}
