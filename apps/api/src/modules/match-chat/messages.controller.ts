import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import type { Message, MessagePage } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import {
  MessageListQueryDto,
  ReadMarkerDto,
  SendMessageDto,
} from "./dto/match-chat.dto";
import { MessageService } from "./message.service";

@Controller("matches/:matchId")
export class MessagesController {
  constructor(private readonly messages: MessageService) {}

  @Get("messages")
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param("matchId", new ParseUUIDPipe()) matchId: string,
    @Query() query: MessageListQueryDto,
  ): Promise<MessagePage> {
    return this.messages.list(user.userId, matchId, query);
  }

  /** A retry with the same `clientMessageId` and text returns the stored message again. */
  @Post("messages")
  send(
    @CurrentUser() user: AuthenticatedUser,
    @Param("matchId", new ParseUUIDPipe()) matchId: string,
    @Body() dto: SendMessageDto,
  ): Promise<Message> {
    return this.messages.send(user.userId, matchId, dto);
  }

  @Put("read-marker")
  @HttpCode(204)
  markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param("matchId", new ParseUUIDPipe()) matchId: string,
    @Body() dto: ReadMarkerDto,
  ): Promise<void> {
    return this.messages.markRead(user.userId, matchId, dto.lastReadMessageId);
  }
}
