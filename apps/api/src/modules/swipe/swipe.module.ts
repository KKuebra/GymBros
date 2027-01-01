import { Module } from "@nestjs/common";
import { LevelFormModule } from "../level-form/level-form.module";
import { ProfileModule } from "../profile/profile.module";
import { MatchChatModule } from "../match-chat/match-chat.module";
import { TrainingGoalsModule } from "../training-goals/training-goals.module";
import { VisibilityModule } from "../visibility/visibility.module";
import { DeckCardService } from "./deck-card.service";
import { DeckFilterController } from "./deck-filter.controller";
import { DeckFilterRepository } from "./deck-filter.repository";
import { DeckFilterService } from "./deck-filter.service";
import { DeckScopeService } from "./deck-scope.service";
import { DeckService } from "./deck.service";
import { LikedPeopleService } from "./liked-people.service";
import { LikesController } from "./likes.controller";
import { LikesService } from "./likes.service";
import { ReceivedLikesController } from "./received-likes.controller";
import { ReceivedLikesService } from "./received-likes.service";
import { SwipeController } from "./swipe.controller";
import { SwipeRepository } from "./swipe.repository";
import { SwipeService } from "./swipe.service";

@Module({
  imports: [
    LevelFormModule,
    MatchChatModule,
    ProfileModule,
    TrainingGoalsModule,
    VisibilityModule,
  ],
  controllers: [
    SwipeController,
    DeckFilterController,
    LikesController,
    ReceivedLikesController,
  ],
  providers: [
    SwipeRepository,
    DeckCardService,
    DeckFilterRepository,
    DeckFilterService,
    DeckScopeService,
    DeckService,
    LikedPeopleService,
    LikesService,
    ReceivedLikesService,
    SwipeService,
  ],
  exports: [SwipeService],
})
export class SwipeModule {}
