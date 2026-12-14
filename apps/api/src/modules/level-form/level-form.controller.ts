import { Body, Controller, Get, Put } from "@nestjs/common";
import type { LevelRatingsResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { PutLevelRatingsDto } from "./dto/put-level-ratings.dto";
import { LevelFormService } from "./level-form.service";

@Controller("me/level-ratings")
export class LevelFormController {
  constructor(private readonly levelForm: LevelFormService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<LevelRatingsResponse> {
    return this.levelForm.get(user.userId);
  }

  @Put()
  put(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PutLevelRatingsDto,
  ): Promise<LevelRatingsResponse> {
    return this.levelForm.put(user.userId, dto);
  }
}
