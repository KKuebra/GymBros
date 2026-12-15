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
const MAX_DISCIPLINES = 32;

/** Absent and `null` both mean "not set"; absent lists mean "no restriction". */
export class PutDeckFilterDto {
  @IsOptional()
  @IsArray({ message: "INVALID_VALUE" })
  @ArrayMaxSize(SPORT_IDS.length, { message: "DUPLICATE_VALUE" })
  @ArrayUnique({ message: "DUPLICATE_VALUE" })
  @IsIn(SPORT_IDS, { each: true, message: "INVALID_VALUE" })
  readonly sportIds?: SportId[];

  @IsOptional()
  @IsArray({ message: "INVALID_VALUE" })
  @ArrayMaxSize(MAX_DISCIPLINES, { message: "INVALID_VALUE" })
  @ArrayUnique({ message: "DUPLICATE_VALUE" })
  @IsString({ each: true, message: "INVALID_VALUE" })
  @MaxLength(MAX_ID_LENGTH, { each: true, message: "INVALID_VALUE" })
  readonly disciplineIds?: string[];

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
