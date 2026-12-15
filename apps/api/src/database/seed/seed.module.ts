import { Module } from "@nestjs/common";
import { AppModule } from "../../app.module";
import { AuthModule } from "../../modules/auth/auth.module";
import { GymMembershipModule } from "../../modules/gym-membership/gym-membership.module";
import { LevelFormModule } from "../../modules/level-form/level-form.module";
import { ProfileModule } from "../../modules/profile/profile.module";
import { SwipeModule } from "../../modules/swipe/swipe.module";
import { TrainingGoalsModule } from "../../modules/training-goals/training-goals.module";
import { TrainingPostsModule } from "../../modules/training-posts/training-posts.module";
import { VisibilityModule } from "../../modules/visibility/visibility.module";
import { DemoPostSeeder } from "./demo-post-seeder";
import { DemoAccounts, DemoOnboarding, DemoSeeder } from "./demo-seeder";

/** Seeder providers live in their own module so the app itself never loads them. */
@Module({
  imports: [
    AppModule,
    AuthModule,
    GymMembershipModule,
    LevelFormModule,
    ProfileModule,
    SwipeModule,
    TrainingGoalsModule,
    TrainingPostsModule,
    VisibilityModule,
  ],
  providers: [DemoOnboarding, DemoAccounts, DemoSeeder, DemoPostSeeder],
})
export class SeedModule {}
