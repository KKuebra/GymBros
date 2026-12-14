import { Module } from "@nestjs/common";
import { GymListModule } from "../gym-list/gym-list.module";
import { GymMembershipController } from "./gym-membership.controller";
import { GymMembershipRepository } from "./gym-membership.repository";
import { GymMembershipService } from "./gym-membership.service";

@Module({
  imports: [GymListModule],
  controllers: [GymMembershipController],
  providers: [GymMembershipRepository, GymMembershipService],
  exports: [GymMembershipService],
})
export class GymMembershipModule {}
