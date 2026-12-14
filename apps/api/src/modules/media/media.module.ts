import { Module } from "@nestjs/common";
import { MediaRepository } from "./media.repository";
import { MediaService } from "./media.service";
import { MediaStorage } from "./media-storage";
import { PhotoProcessor } from "./photo-processor";

@Module({
  providers: [MediaRepository, MediaStorage, PhotoProcessor, MediaService],
  exports: [MediaService],
})
export class MediaModule {}
