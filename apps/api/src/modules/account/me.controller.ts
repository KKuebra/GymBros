import { Body, Controller, Get, HttpCode, Put } from "@nestjs/common";
import type { MeResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { AcceptTermsDto } from "./dto/accept-terms.dto";
import { OnboardingService } from "./onboarding.service";
import { TermsService } from "./terms.service";

@Controller("me")
export class MeController {
  constructor(
    private readonly onboarding: OnboardingService,
    private readonly terms: TermsService,
  ) {}

  @Get()
  async get(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    const [onboarding, termsAcceptanceRequired] = await Promise.all([
      this.onboarding.getMe(user.userId),
      this.terms.isAcceptanceRequired(user.userId),
    ]);
    return { ...onboarding, termsAcceptanceRequired };
  }

  @Put("terms-acceptance")
  @HttpCode(204)
  acceptTerms(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: AcceptTermsDto,
  ): Promise<void> {
    return this.terms.accept(user.userId, body.version);
  }
}
