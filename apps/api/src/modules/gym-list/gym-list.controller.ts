import { Body, Controller, Get, Post, Res } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import type { CreateGymResponse, GymListResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import type { HttpResponse } from "../../common/http/http-types";
import { UserRateLimit } from "../../common/rate-limit/user-rate-limit.decorator";
import { CreateGymDto } from "./dto/create-gym.dto";
import { GymListService } from "./gym-list.service";
import { GymSubmissionService } from "./gym-submission.service";

const CREATES_PER_WINDOW = 5;
const WINDOW_SECONDS = 24 * 60 * 60;

@Controller("gyms")
export class GymListController {
  constructor(
    private readonly gyms: GymListService,
    private readonly submissions: GymSubmissionService,
  ) {}

  /**
   * @deprecated Curated gyms only, for the TestFlight build in use; removed by
   * GB-052. New app code uses `POST /v1/gym-searches`.
   */
  @Get()
  @ApiOperation({ deprecated: true })
  list(): Promise<GymListResponse> {
    return this.gyms.list();
  }

  /** `201` for a new pending gym, `200` when the caller already has it pending. */
  @Post()
  @UserRateLimit(CREATES_PER_WINDOW, WINDOW_SECONDS)
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateGymDto,
    @Res({ passthrough: true }) response: HttpResponse,
  ): Promise<CreateGymResponse> {
    const { gym, created } = await this.submissions.submit(user.userId, dto);
    response.status(created ? 201 : 200);
    return { gym };
  }
}
