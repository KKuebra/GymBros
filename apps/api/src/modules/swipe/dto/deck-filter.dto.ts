import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
} from "class-validator";
import { LEVEL_CATEGORIES, LEVELS, TRAINING_GOALS } from "@gymbro/shared";
import type { Level, LevelCategory, TrainingGoal } from "@gymbro/shared";

/** Absent and `null` both mean "not set". */
export class PutDeckFilterDto {
  @IsOptional()
  @IsIn(LEVEL_CATEGORIES, { message: "INVALID_VALUE" })
  readonly category?: LevelCategory | null;

  @IsOptional()
  @IsIn(LEVELS, { message: "INVALID_VALUE" })
  readonly levelFrom?: Level | null;

  @IsOptional()
  @IsIn(LEVELS, { message: "INVALID_VALUE" })
  readonly levelTo?: Level | null;

  @IsOptional()
  @IsArray({ message: "INVALID_VALUE" })
  @ArrayMaxSize(TRAINING_GOALS.length, { message: "DUPLICATE_GOAL" })
  @ArrayUnique({ message: "DUPLICATE_GOAL" })
  @IsIn(TRAINING_GOALS, { each: true, message: "INVALID_VALUE" })
  readonly goals?: TrainingGoal[];
}
