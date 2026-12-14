import { Transform, Type } from "class-transformer";
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from "class-validator";

const PAGE_DEFAULT = 30;
const PAGE_MAX = 50;
const CURSOR_MAX_LENGTH = 200;

export class PageQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "OUT_OF_RANGE" })
  @Min(1, { message: "OUT_OF_RANGE" })
  @Max(PAGE_MAX, { message: "OUT_OF_RANGE" })
  readonly limit: number = PAGE_DEFAULT;
}

export class MatchListQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(CURSOR_MAX_LENGTH, { message: "INVALID_VALUE" })
  readonly cursor?: string;
}

export class MessageListQueryDto extends PageQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(CURSOR_MAX_LENGTH, { message: "INVALID_VALUE" })
  readonly before?: string;
}

export class SendMessageDto {
  @Matches(/^[A-Za-z0-9_-]{16,64}$/, { message: "INVALID_FORMAT" })
  readonly clientMessageId!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString({ message: "REQUIRED" })
  @IsNotEmpty({ message: "REQUIRED" })
  readonly body!: string;
}

export class ReadMarkerDto {
  @IsUUID(undefined, { message: "INVALID_FORMAT" })
  readonly lastReadMessageId!: string;
}
