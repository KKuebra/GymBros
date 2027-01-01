import { Module } from "@nestjs/common";
import { GymListController } from "./gym-list.controller";
import { GymListRepository } from "./gym-list.repository";
import { GymListService } from "./gym-list.service";
import { GymSearchesController } from "./gym-searches.controller";
import { GymSubmissionRepository } from "./gym-submission.repository";
import { GymSubmissionService } from "./gym-submission.service";

@Module({
  controllers: [GymListController, GymSearchesController],
  providers: [
    GymListRepository,
    GymListService,
    GymSubmissionRepository,
    GymSubmissionService,
  ],
  exports: [GymListService],
})
export class GymListModule {}
