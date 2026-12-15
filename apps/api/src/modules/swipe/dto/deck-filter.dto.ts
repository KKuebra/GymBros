import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import { SPORT_IDS, TRAINING_GOALS, TRAINING_LEVELS } from "@gymbro/shared";
import type { SportId, TrainingGoal, TrainingLevel } from "@gymbro/shared";

const MAX_ID_LENGTH = 64;

/** Absent and `null` both mean "not set". */
export class PutDeckFilterDto {
  @IsOptional()
  @IsIn(SPORT_IDS, { message: "INVALID_VALUE" })
  readonly sportId?: SportId | null;

  @IsOptional()
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(MAX_ID_LENGTH, { message: "INVALID_VALUE" })
  readonly disciplineId?: string | null;

  @IsOptional()
  @IsIn(TRAINING_LEVELS, { message: "INVALID_VALUE" })
  readonly levelFrom?: TrainingLevel | null;

  @IsOptional()
  @IsIn(TRAINING_LEVELS, { message: "INVALID_VALUE" })
  readonly levelTo?: TrainingLevel | null;

  @IsOptional()
  @IsArray({ message: "INVALID_VALUE" })
  @ArrayMaxSize(TRAINING_GOALS.length, { message: "DUPLICATE_GOAL" })
  @ArrayUnique({ message: "DUPLICATE_GOAL" })
  @IsIn(TRAINING_GOALS, { each: true, message: "INVALID_VALUE" })
  readonly goals?: TrainingGoal[];
}
