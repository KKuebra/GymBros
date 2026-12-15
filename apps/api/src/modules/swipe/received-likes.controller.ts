import { Controller, Get } from "@nestjs/common";
import type { ReceivedLikesResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { ReceivedLikesService } from "./received-likes.service";

@Controller("me/likes-received")
export class ReceivedLikesController {
  constructor(private readonly received: ReceivedLikesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<ReceivedLikesResponse> {
    return this.received.list(user.userId);
  }
}
