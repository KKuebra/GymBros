import { Body, Controller, Get, Post, Query, Res } from "@nestjs/common";
import type { DeckResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import type { HttpResponse } from "../../common/http/http-types";
import { DeckService } from "./deck.service";
import { DeckQueryDto, SwipeDto } from "./dto/swipe.dto";
import { SwipeService } from "./swipe.service";

@Controller()
export class SwipeController {
  constructor(
    private readonly deck: DeckService,
    private readonly swipes: SwipeService,
  ) {}

  @Get("deck")
  getDeck(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DeckQueryDto,
  ): Promise<DeckResponse> {
    return this.deck.getDeck(user.userId, query.limit);
  }

  /** `201` for a new decision, `200` for an identical replay. */
  @Post("swipes")
  async decide(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SwipeDto,
    @Res() response: HttpResponse,
  ): Promise<void> {
    const result = await this.swipes.decide(
      user.userId,
      dto.targetUserId,
      dto.decision,
    );
    response.status(result.created ? 201 : 200).json(result.response);
  }
}
