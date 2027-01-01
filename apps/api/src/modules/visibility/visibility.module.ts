import { Module } from "@nestjs/common";
import { GymMembershipModule } from "../gym-membership/gym-membership.module";
import { LevelFormModule } from "../level-form/level-form.module";
import { ProfileModule } from "../profile/profile.module";
import { SafetyModule } from "../safety/safety.module";
import { CompleteAccountsService } from "./complete-accounts.service";
import { VisibilityService } from "./visibility.service";

@Module({
  imports: [GymMembershipModule, LevelFormModule, ProfileModule, SafetyModule],
  providers: [CompleteAccountsService, VisibilityService],
  exports: [VisibilityService],
})
export class VisibilityModule {}
