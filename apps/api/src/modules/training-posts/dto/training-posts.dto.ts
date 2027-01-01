import { Transform, Type } from "class-transformer";
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { POST_CAPTION_MAX_LENGTH } from "@gymbro/shared";

const LIST_DEFAULT_LIMIT = 30;
const LIST_MAX_LIMIT = 50;

/** Text part of the multipart `POST /v1/training-posts`. */
export class CreatePostDto {
  /** An empty caption counts as none. */
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() || undefined : value,
  )
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(POST_CAPTION_MAX_LENGTH, { message: "TOO_LONG" })
  readonly caption?: string;
}

export class PostListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "OUT_OF_RANGE" })
  @Min(1, { message: "OUT_OF_RANGE" })
  @Max(LIST_MAX_LIMIT, { message: "OUT_OF_RANGE" })
  readonly limit: number = LIST_DEFAULT_LIMIT;
}
