import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  ValidateNested,
} from "class-validator";
import { LEVEL_CATEGORIES, LEVELS } from "@gymbro/shared";
import type { Level, LevelCategory } from "@gymbro/shared";

export class LevelRatingDto {
  @IsIn(LEVEL_CATEGORIES, { message: "INVALID_VALUE" })
  readonly category!: LevelCategory;

  @IsIn(LEVELS, { message: "INVALID_VALUE" })
  readonly level!: Level;
}

export class PutLevelRatingsDto {
  @IsArray({ message: "AT_LEAST_ONE_REQUIRED" })
  @ArrayMinSize(1, { message: "AT_LEAST_ONE_REQUIRED" })
  @ArrayMaxSize(LEVEL_CATEGORIES.length, { message: "DUPLICATE_CATEGORY" })
  @ValidateNested({ each: true })
  @Type(() => LevelRatingDto)
  readonly ratings!: LevelRatingDto[];
}
