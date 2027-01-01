import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { ProfileResponse } from "@gymbro/shared";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import { ValidationFailedError } from "../../common/problem/domain-error";
import {
  CreateProfileDto,
  toUpdateRequest,
  UpdateProfileDto,
} from "./dto/profile.dto";
import { PHOTO_UPLOAD_OPTIONS, PhotoTooLargeFilter } from "./photo-upload";
import type { UploadedPhoto } from "./photo-upload";
import { ProfileService } from "./profile.service";

const PHOTO_FIELD = "photo";

@Controller("me/profile")
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<ProfileResponse> {
    return this.profiles.get(user.userId);
  }

  @Post()
  @UseFilters(PhotoTooLargeFilter)
  @UseInterceptors(FileInterceptor(PHOTO_FIELD, PHOTO_UPLOAD_OPTIONS))
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProfileDto,
    @UploadedFile() photo?: UploadedPhoto,
  ): Promise<ProfileResponse> {
    return this.profiles.create(user.userId, dto.displayName, photo?.buffer);
  }

  @Patch()
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<ProfileResponse> {
    return this.profiles.update(user.userId, toUpdateRequest(dto));
  }

  @Put("photo")
  @UseFilters(PhotoTooLargeFilter)
  @UseInterceptors(FileInterceptor(PHOTO_FIELD, PHOTO_UPLOAD_OPTIONS))
  replacePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() photo?: UploadedPhoto,
  ): Promise<ProfileResponse> {
    if (!photo) {
      throw new ValidationFailedError([
        { field: PHOTO_FIELD, code: "REQUIRED" },
      ]);
    }
    return this.profiles.replacePhoto(user.userId, photo.buffer);
  }
}
