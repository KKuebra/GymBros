import { Body, Controller, Get, Put } from "@nestjs/common";
import type { TrainingGoalsResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { PutTrainingGoalsDto } from "./dto/put-training-goals.dto";
import { TrainingGoalsService } from "./training-goals.service";

@Controller("me/training-goals")
export class TrainingGoalsController {
  constructor(private readonly goals: TrainingGoalsService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<TrainingGoalsResponse> {
    return this.goals.get(user.userId);
  }

  @Put()
  put(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PutTrainingGoalsDto,
  ): Promise<TrainingGoalsResponse> {
    return this.goals.put(user.userId, dto);
  }
}
