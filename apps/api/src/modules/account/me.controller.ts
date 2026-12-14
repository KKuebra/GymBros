import { Controller, Get } from "@nestjs/common";
import type { MeResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { OnboardingService } from "./onboarding.service";

@Controller("me")
export class MeController {
  constructor(private readonly onboarding: OnboardingService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    return this.onboarding.getMe(user.userId);
  }
}
