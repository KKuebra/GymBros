import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type {
  FeedResponse,
  OwnPostsResponse,
  OwnTrainingPost,
} from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { ValidationFailedError } from "../../common/problem/domain-error";
import { MediaQueryDto } from "../media-delivery/dto/media-query.dto";
import {
  PHOTO_UPLOAD_OPTIONS,
  PhotoTooLargeFilter,
} from "../profile/photo-upload";
import type { UploadedPhoto } from "../profile/photo-upload";
import { FeedService } from "./feed.service";
import { CreatePostDto, PostListQueryDto } from "./dto/training-posts.dto";
import { TrainingPostsService } from "./training-posts.service";

const PHOTO_FIELD = "photo";

@Controller("training-posts")
export class TrainingPostsController {
  constructor(
    private readonly posts: TrainingPostsService,
    private readonly feeds: FeedService,
  ) {}

  @Post()
  @UseFilters(PhotoTooLargeFilter)
  @UseInterceptors(FileInterceptor(PHOTO_FIELD, PHOTO_UPLOAD_OPTIONS))
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePostDto,
    @UploadedFile() photo?: UploadedPhoto,
  ): Promise<OwnTrainingPost> {
    if (!photo) {
      throw new ValidationFailedError([
        { field: PHOTO_FIELD, code: "REQUIRED" },
      ]);
    }
    return this.posts.create(user.userId, photo.buffer, dto.caption);
  }

  @Get("feed")
  @Header("Cache-Control", "no-store")
  feed(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PostListQueryDto,
  ): Promise<FeedResponse> {
    return this.feeds.getFeed(user.userId, query.limit);
  }

  @Get(":postId/image")
  @Header("Cache-Control", "private, no-store")
  async image(
    @CurrentUser() user: AuthenticatedUser,
    @Param("postId", new ParseUUIDPipe()) postId: string,
    @Query() query: MediaQueryDto,
  ): Promise<StreamableFile> {
    const file = await this.posts.readImage(user.userId, postId, query.variant);
    return new StreamableFile(file, { type: "image/jpeg" });
  }

  @Delete(":postId")
  @HttpCode(204)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("postId", new ParseUUIDPipe()) postId: string,
  ): Promise<void> {
    await this.posts.delete(user.userId, postId);
  }
}

@Controller("me/training-posts")
export class OwnTrainingPostsController {
  constructor(private readonly posts: TrainingPostsService) {}

  /** Own posts of all days, newest first. */
  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PostListQueryDto,
  ): Promise<OwnPostsResponse> {
    return this.posts.listOwn(user.userId, query.limit);
  }
}
