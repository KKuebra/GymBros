import { Module } from "@nestjs/common";
import { GymMembershipModule } from "../gym-membership/gym-membership.module";
import { MediaModule } from "../media/media.module";
import { ProfileModule } from "../profile/profile.module";
import { VisibilityModule } from "../visibility/visibility.module";
import {
  OwnTrainingPostsController,
  TrainingPostsController,
} from "./training-posts.controller";
import { CommunityDays } from "./community-days";
import { FeedService } from "./feed.service";
import { PostAccess } from "./post-access";
import { TrainingPostsRepository } from "./training-posts.repository";
import { TrainingPostsService } from "./training-posts.service";

@Module({
  imports: [GymMembershipModule, MediaModule, ProfileModule, VisibilityModule],
  controllers: [TrainingPostsController, OwnTrainingPostsController],
  providers: [
    TrainingPostsRepository,
    CommunityDays,
    PostAccess,
    FeedService,
    TrainingPostsService,
  ],
  exports: [TrainingPostsService],
})
export class TrainingPostsModule {}
