import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
} from "@nestjs/common";
import type { LikesResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { LikesService } from "./likes.service";

@Controller("me/likes")
export class LikesController {
  constructor(private readonly likes: LikesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<LikesResponse> {
    return this.likes.list(user.userId);
  }

  @Delete(":targetUserId")
  @HttpCode(204)
  withdraw(
    @CurrentUser() user: AuthenticatedUser,
    @Param("targetUserId", new ParseUUIDPipe()) targetUserId: string,
  ): Promise<void> {
    return this.likes.withdraw(user.userId, targetUserId);
  }
}
