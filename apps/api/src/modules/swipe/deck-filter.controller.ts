import { Body, Controller, Delete, Get, HttpCode, Put } from "@nestjs/common";
import type { DeckFilterResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { DeckFilterService } from "./deck-filter.service";
import { PutDeckFilterDto } from "./dto/deck-filter.dto";

@Controller("me/deck-filter")
export class DeckFilterController {
  constructor(private readonly filters: DeckFilterService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<DeckFilterResponse> {
    return this.filters.get(user.userId);
  }

  @Put()
  put(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PutDeckFilterDto,
  ): Promise<DeckFilterResponse> {
    return this.filters.put(user.userId, {
      sportIds: dto.sportIds ?? [],
      disciplineIds: dto.disciplineIds ?? [],
      levelFrom: dto.levelFrom ?? null,
      levelTo: dto.levelTo ?? null,
      goals: dto.goals ?? [],
    });
  }

  @Delete()
  @HttpCode(204)
  clear(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.filters.clear(user.userId);
  }
}
