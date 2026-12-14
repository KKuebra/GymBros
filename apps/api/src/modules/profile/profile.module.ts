import { Module } from "@nestjs/common";
import { GymMembershipModule } from "../gym-membership/gym-membership.module";
import { LevelFormModule } from "../level-form/level-form.module";
import { MediaModule } from "../media/media.module";
import { ProfileController } from "./profile.controller";
import { ProfileRepository } from "./profile.repository";
import { PublicCardService } from "./public-card.service";
import { ProfileService } from "./profile.service";

@Module({
  imports: [GymMembershipModule, LevelFormModule, MediaModule],
  controllers: [ProfileController],
  providers: [ProfileRepository, ProfileService, PublicCardService],
  exports: [ProfileService, PublicCardService],
})
export class ProfileModule {}
