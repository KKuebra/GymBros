import { Body, Controller, Get, HttpCode, Post } from "@nestjs/common";
import type {
  LevelAssessmentsResponse,
  SubmitLevelAssessmentResponse,
} from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { SubmitLevelAssessmentDto } from "./dto/submit-level-assessment.dto";
import { LevelFormService } from "./level-form.service";

@Controller("me/level-assessments")
export class LevelFormController {
  constructor(private readonly levelForm: LevelFormService) {}

  @Get()
  get(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<LevelAssessmentsResponse> {
    return this.levelForm.get(user.userId);
  }

  /** Scores the answers; stores the result unless the follow-up question must be asked first. */
  @Post()
  @HttpCode(200)
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitLevelAssessmentDto,
  ): Promise<SubmitLevelAssessmentResponse> {
    return this.levelForm.submit(user.userId, dto);
  }
}
