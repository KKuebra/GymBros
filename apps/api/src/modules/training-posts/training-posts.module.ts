import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { ProfileModule } from "../profile/profile.module";
import { VisibilityModule } from "../visibility/visibility.module";
import {
  OwnTrainingPostsController,
  TrainingPostsController,
} from "./training-posts.controller";
import { FeedService } from "./feed.service";
import { PostAccess } from "./post-access";
import { TrainingPostsRepository } from "./training-posts.repository";
import { TrainingPostsService } from "./training-posts.service";

@Module({
  imports: [MediaModule, ProfileModule, VisibilityModule],
  controllers: [TrainingPostsController, OwnTrainingPostsController],
  providers: [
    TrainingPostsRepository,
    PostAccess,
    FeedService,
    TrainingPostsService,
  ],
  exports: [TrainingPostsService],
})
export class TrainingPostsModule {}
