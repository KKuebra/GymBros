import { Module } from "@nestjs/common";
import { MatchChatModule } from "../match-chat/match-chat.module";
import { ProfileModule } from "../profile/profile.module";
import { SafetyModule } from "../safety/safety.module";
import { SwipeModule } from "../swipe/swipe.module";
import { BlockListService } from "./block-list.service";
import { BlocksController } from "./blocks.controller";
import { BlocksService } from "./blocks.service";
import { PairContactService } from "./pair-contact.service";

@Module({
  imports: [MatchChatModule, ProfileModule, SafetyModule, SwipeModule],
  controllers: [BlocksController],
  providers: [BlockListService, BlocksService, PairContactService],
})
export class BlocksModule {}
