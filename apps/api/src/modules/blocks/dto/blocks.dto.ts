import { Type } from "class-transformer";
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";

const PAGE_DEFAULT = 50;
const PAGE_MAX = 100;
const CURSOR_MAX_LENGTH = 200;

export class BlockParamsDto {
  @IsUUID(undefined, { message: "INVALID_FORMAT" })
  readonly userId!: string;
}

export class BlockListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "OUT_OF_RANGE" })
  @Min(1, { message: "OUT_OF_RANGE" })
  @Max(PAGE_MAX, { message: "OUT_OF_RANGE" })
  readonly limit: number = PAGE_DEFAULT;

  @IsOptional()
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(CURSOR_MAX_LENGTH, { message: "INVALID_VALUE" })
  readonly cursor?: string;
}
