import { Module } from "@nestjs/common";
import { GymMembershipModule } from "../gym-membership/gym-membership.module";
import { LevelFormModule } from "../level-form/level-form.module";
import { ProfileModule } from "../profile/profile.module";
import { VisibilityService } from "./visibility.service";

@Module({
  imports: [GymMembershipModule, LevelFormModule, ProfileModule],
  providers: [VisibilityService],
  exports: [VisibilityService],
})
export class VisibilityModule {}
