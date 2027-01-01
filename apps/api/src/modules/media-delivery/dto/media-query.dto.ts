import { IsIn, IsOptional } from "class-validator";
import { MEDIA_VARIANTS } from "../../media/domain/photo";
import type { MediaVariant } from "../../media/domain/photo";

export class MediaQueryDto {
  @IsOptional()
  @IsIn(MEDIA_VARIANTS, { message: "INVALID_VALUE" })
  readonly variant: MediaVariant = "full";
}
