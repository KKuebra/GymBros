import { Module } from "@nestjs/common";
import { LevelFormController } from "./level-form.controller";
import { LevelFormRepository } from "./level-form.repository";
import { LevelFormService } from "./level-form.service";

@Module({
  controllers: [LevelFormController],
  providers: [LevelFormRepository, LevelFormService],
  exports: [LevelFormService],
})
export class LevelFormModule {}
