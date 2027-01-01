import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { LevelAssessment, Sport } from "@/shared/api";
import { fetchAssessments, submitAssessment } from "../api/level-form.api";
import type { SubmitLevelAssessmentRequest } from "../api/level-form.api";
import {
  askFollowUp,
  chooseAnswer,
  chooseDiscipline,
  chooseFollowUp,
  chooseSport,
  EMPTY_DRAFT,
  toRequest,
} from "../model/draft";
import type { Draft } from "../model/draft";
import { findSport } from "../model/catalogue";

export const ASSESSMENTS_KEY = ["level-assessments"] as const;

export function useAssessments() {
  return useQuery({ queryKey: ASSESSMENTS_KEY, queryFn: fetchAssessments });
}

/** Stores a result; the "me" query tells the router which onboarding step is next. */
function useSubmitAssessment(onResponse: (r: SubmitResult) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SubmitLevelAssessmentRequest) =>
      submitAssessment(request),
    onSuccess: async (response) => {
      if (response.status === "assessed") {
        await queryClient.invalidateQueries({ queryKey: ["me"] });
        await queryClient.invalidateQueries({ queryKey: ASSESSMENTS_KEY });
      }
      onResponse(response);
    },
  });
}

type SubmitResult = Awaited<ReturnType<typeof submitAssessment>>;

/** The questionnaire state: draft answers, the shown result and the submit call. */
export function useLevelForm() {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [result, setResult] = useState<LevelAssessment | undefined>();
  const submitMutation = useSubmitAssessment((response) => {
    if (response.status === "assessed") setResult(response.assessment);
    else setDraft((current) => askFollowUp(current));
  });

  // Every edit hides the old result and error.
  const edit = (change: (current: Draft) => Draft) => {
    setResult(undefined);
    submitMutation.reset();
    setDraft(change);
  };

  const sport: Sport | undefined = findSport(draft.sportId);
  const request = toRequest(draft, sport);

  return {
    draft,
    sport,
    result,
    submit: submitMutation,
    canSubmit: request !== undefined,
    chooseSport: (id: Sport["id"]) => edit(() => chooseSport(id)),
    chooseDiscipline: (id: string) => edit((d) => chooseDiscipline(d, id)),
    chooseAnswer: (index: number, choice: string) =>
      edit((d) => chooseAnswer(d, index, choice)),
    chooseFollowUp: (choice: string) => edit((d) => chooseFollowUp(d, choice)),
    submitDraft: () => request && submitMutation.mutate(request),
    startAnother: () => edit(() => EMPTY_DRAFT),
  };
}
