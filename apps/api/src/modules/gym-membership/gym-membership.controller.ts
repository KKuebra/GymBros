import { Body, Controller, Get, Put } from "@nestjs/common";
import type { GymMembershipResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { PutGymMembershipDto } from "./dto/put-gym-membership.dto";
import { GymMembershipService } from "./gym-membership.service";

@Controller("me/gym-membership")
export class GymMembershipController {
  constructor(private readonly memberships: GymMembershipService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<GymMembershipResponse> {
    return this.memberships.get(user.userId);
  }

  @Put()
  put(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PutGymMembershipDto,
  ): Promise<GymMembershipResponse> {
    return this.memberships.put(user.userId, dto);
  }
}
