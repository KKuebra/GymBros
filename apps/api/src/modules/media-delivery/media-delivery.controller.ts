import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Query,
  StreamableFile,
} from "@nestjs/common";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { MediaService } from "../media/media.service";
import { VisibilityService } from "../visibility/visibility.service";
import { NotFoundError } from "../../common/problem/domain-error";
import { MediaQueryDto } from "./dto/media-query.dto";

/**
 * Serves photos to people who may see them. Lives apart from `media` so that
 * `media` does not depend on `visibility` (which depends on `profile` -> `media`).
 */
@Controller("media")
export class MediaDeliveryController {
  constructor(
    private readonly media: MediaService,
    private readonly visibility: VisibilityService,
  ) {}

  @Get(":mediaId")
  @Header("Cache-Control", "private, max-age=86400, immutable")
  async get(
    @CurrentUser() user: AuthenticatedUser,
    @Param("mediaId", new ParseUUIDPipe()) mediaId: string,
    @Query() query: MediaQueryDto,
  ): Promise<StreamableFile> {
    const media = await this.media.find(mediaId);
    // Unknown and not-visible look the same (no existence leak). Post images
    // are served only by the training-posts module, which applies the day lock.
    if (
      !media ||
      media.purpose !== "profile_photo" ||
      !(await this.visibility.canSeeMediaOf(user.userId, media.ownerUserId))
    ) {
      throw new NotFoundError();
    }
    const file = await this.media.read(media, query.variant);
    return new StreamableFile(file, { type: "image/jpeg" });
  }
}
