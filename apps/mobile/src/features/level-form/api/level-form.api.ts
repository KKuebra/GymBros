import type {
  LevelAssessmentsResponse,
  SubmitLevelAssessmentRequest,
  SubmitLevelAssessmentResponse,
} from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type {
  LevelAssessmentsResponse,
  SubmitLevelAssessmentRequest,
  SubmitLevelAssessmentResponse,
} from "@gymbro/shared";

export function fetchAssessments(): Promise<LevelAssessmentsResponse> {
  return apiRequest("/me/level-assessments");
}

/** The API scores the answers; it may ask for the follow-up question before storing. */
export function submitAssessment(
  body: SubmitLevelAssessmentRequest,
): Promise<SubmitLevelAssessmentResponse> {
  return apiRequest("/me/level-assessments", { method: "POST", body });
}
