import { Module } from "@nestjs/common";
import { ProfileModule } from "../profile/profile.module";
import { MatchRepository } from "./match.repository";
import { MatchService } from "./match.service";
import { MatchesController } from "./matches.controller";
import { MessageRepository } from "./message.repository";
import { MessageService } from "./message.service";
import { MessagesController } from "./messages.controller";

@Module({
  imports: [ProfileModule],
  controllers: [MatchesController, MessagesController],
  providers: [MatchRepository, MatchService, MessageRepository, MessageService],
  exports: [MatchService],
})
export class MatchChatModule {}
