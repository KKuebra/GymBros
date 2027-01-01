import { Module } from "@nestjs/common";
import { GymListController } from "./gym-list.controller";
import { GymListRepository } from "./gym-list.repository";
import { GymListService } from "./gym-list.service";

@Module({
  controllers: [GymListController],
  providers: [GymListRepository, GymListService],
  exports: [GymListService],
})
export class GymListModule {}
