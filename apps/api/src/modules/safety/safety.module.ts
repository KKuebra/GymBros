import { Module } from "@nestjs/common";
import { BlockRecordsService } from "./block-records.service";
import { BlocksRepository } from "./blocks.repository";
import { ExclusionsRepository } from "./exclusions.repository";
import { ExclusionsService } from "./exclusions.service";

/** Low-level module for blocks, hides and reports; depends on no other feature module. */
@Module({
  providers: [
    BlocksRepository,
    BlockRecordsService,
    ExclusionsRepository,
    ExclusionsService,
  ],
  exports: [BlockRecordsService, ExclusionsService],
})
export class SafetyModule {}
