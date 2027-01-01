import { Module } from "@nestjs/common";
import { TrainingGoalsController } from "./training-goals.controller";
import { TrainingGoalsRepository } from "./training-goals.repository";
import { TrainingGoalsService } from "./training-goals.service";

@Module({
  controllers: [TrainingGoalsController],
  providers: [TrainingGoalsRepository, TrainingGoalsService],
  exports: [TrainingGoalsService],
})
export class TrainingGoalsModule {}
