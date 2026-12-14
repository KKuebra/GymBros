import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Query,
} from "@nestjs/common";
import type {
  ChatSummary,
  MatchDetail,
  MatchListResponse,
} from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { MatchListQueryDto } from "./dto/match-chat.dto";
import { MatchService } from "./match.service";
import { MessageService } from "./message.service";

@Controller()
export class MatchesController {
  constructor(
    private readonly matches: MatchService,
    private readonly messages: MessageService,
  ) {}

  @Get("matches")
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: MatchListQueryDto,
  ): Promise<MatchListResponse> {
    return this.matches.list(user.userId, query.limit, query.cursor);
  }

  @Get("matches/:matchId")
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param("matchId", new ParseUUIDPipe()) matchId: string,
  ): Promise<MatchDetail> {
    return this.matches.get(user.userId, matchId);
  }

  @Delete("matches/:matchId")
  @HttpCode(204)
  end(
    @CurrentUser() user: AuthenticatedUser,
    @Param("matchId", new ParseUUIDPipe()) matchId: string,
  ): Promise<void> {
    return this.matches.end(user.userId, matchId);
  }

  @Get("me/chat-summary")
  chatSummary(@CurrentUser() user: AuthenticatedUser): Promise<ChatSummary> {
    return this.messages.chatSummary(user.userId);
  }
}
