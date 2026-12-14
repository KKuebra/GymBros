import { Module } from "@nestjs/common";
import { ProfileModule } from "../profile/profile.module";
import { MatchChatModule } from "../match-chat/match-chat.module";

import { VisibilityModule } from "../visibility/visibility.module";
import { DeckService } from "./deck.service";
import { SwipeController } from "./swipe.controller";
import { SwipeRepository } from "./swipe.repository";
import { SwipeService } from "./swipe.service";

@Module({
  imports: [MatchChatModule, ProfileModule, VisibilityModule],
  controllers: [SwipeController],
  providers: [SwipeRepository, DeckService, SwipeService],
  exports: [SwipeService],
})
export class SwipeModule {}
