import { Module } from "@nestjs/common";
import { MailModule } from "./common/mail/mail.module";
import { RateLimitModule } from "./common/rate-limit/rate-limit.module";
import { ClockModule } from "./common/time/clock";
import { AppConfigModule } from "./config/app-config.module";
import { DatabaseModule } from "./database/database.module";
import { AccountModule } from "./modules/account/account.module";
import { AuthModule } from "./modules/auth/auth.module";
import { BlocksModule } from "./modules/blocks/blocks.module";
import { GymListModule } from "./modules/gym-list/gym-list.module";
import { GymMembershipModule } from "./modules/gym-membership/gym-membership.module";
import { HealthModule } from "./modules/health/health.module";
import { LevelFormModule } from "./modules/level-form/level-form.module";
import { MatchChatModule } from "./modules/match-chat/match-chat.module";
import { MediaDeliveryModule } from "./modules/media-delivery/media-delivery.module";
import { ProfileModule } from "./modules/profile/profile.module";
import { SwipeModule } from "./modules/swipe/swipe.module";
import { TrainingGoalsModule } from "./modules/training-goals/training-goals.module";
import { TrainingPostsModule } from "./modules/training-posts/training-posts.module";

@Module({
  imports: [
    AppConfigModule,
    ClockModule,
    DatabaseModule,
    MailModule,
    RateLimitModule,
    AuthModule,
    HealthModule,
    AccountModule,
    GymListModule,
    GymMembershipModule,
    LevelFormModule,
    ProfileModule,
    TrainingGoalsModule,
    MediaDeliveryModule,
    SwipeModule,
    MatchChatModule,
    TrainingPostsModule,
    BlocksModule,
  ],
})
export class AppModule {}
