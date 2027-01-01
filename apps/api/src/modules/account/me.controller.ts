import { Body, Controller, Get, HttpCode, Post, Put } from "@nestjs/common";
import type { MeResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { CorrelationId } from "../../common/http/correlation-id.decorator";
import { UserRateLimit } from "../../common/rate-limit/user-rate-limit.decorator";
import { AcceptTermsDto } from "./dto/accept-terms.dto";
import { DeleteAccountDto } from "./dto/delete-account.dto";
import { OnboardingService } from "./onboarding.service";
import { SelfDeletionService } from "./self-deletion.service";
import { TermsService } from "./terms.service";

const DELETION_LIMIT = 5;
const DELETION_WINDOW_SECONDS = 15 * 60;

@Controller("me")
export class MeController {
  constructor(
    private readonly onboarding: OnboardingService,
    private readonly terms: TermsService,
    private readonly selfDeletion: SelfDeletionService,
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

  /** Immediate and final; the limit keeps the password check from being a guessing oracle. */
  @Post("deletion")
  @HttpCode(204)
  @UserRateLimit(DELETION_LIMIT, DELETION_WINDOW_SECONDS)
  deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: DeleteAccountDto,
    @CorrelationId() correlationId?: string,
  ): Promise<void> {
    return this.selfDeletion.deleteOwnAccount(
      user.userId,
      body.password,
      correlationId,
    );
  }
}
