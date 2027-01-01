import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import type { GymSearchResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { UserRateLimit } from "../../common/rate-limit/user-rate-limit.decorator";
import { SearchGymsDto } from "./dto/search-gyms.dto";
import { GymListService } from "./gym-list.service";

const SEARCHES_PER_WINDOW = 60;
const WINDOW_SECONDS = 60;

@Controller("gym-searches")
export class GymSearchesController {
  constructor(private readonly gyms: GymListService) {}

  /** `POST` keeps the search text out of URLs and access logs; nothing is created. */
  @Post()
  @HttpCode(200)
  @UserRateLimit(SEARCHES_PER_WINDOW, WINDOW_SECONDS)
  search(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SearchGymsDto,
  ): Promise<GymSearchResponse> {
    return this.gyms.search(user.userId, dto.query);
  }
}
