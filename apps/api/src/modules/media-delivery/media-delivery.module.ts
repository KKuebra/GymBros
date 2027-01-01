import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { VisibilityModule } from "../visibility/visibility.module";
import { MediaDeliveryController } from "./media-delivery.controller";

@Module({
  imports: [MediaModule, VisibilityModule],
  controllers: [MediaDeliveryController],
})
export class MediaDeliveryModule {}
