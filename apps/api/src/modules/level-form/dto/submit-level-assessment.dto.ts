import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import { QUESTION_COUNT, SPORT_IDS } from "@gymbro/shared";
import type { SportId } from "@gymbro/shared";

const MAX_ID_LENGTH = 64;

/** Shape only; ids are checked against the questionnaire catalogue in the domain. */
export class SubmitLevelAssessmentDto {
  @IsIn(SPORT_IDS, { message: "INVALID_VALUE" })
  readonly sportId!: SportId;

  @IsOptional()
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(MAX_ID_LENGTH, { message: "INVALID_VALUE" })
  readonly disciplineId?: string;

  @IsArray({ message: "INVALID_COUNT" })
  @ArrayMinSize(QUESTION_COUNT, { message: "INVALID_COUNT" })
  @ArrayMaxSize(QUESTION_COUNT, { message: "INVALID_COUNT" })
  @IsString({ each: true, message: "INVALID_VALUE" })
  @MaxLength(MAX_ID_LENGTH, { each: true, message: "INVALID_VALUE" })
  readonly answers!: string[];

  @IsOptional()
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(MAX_ID_LENGTH, { message: "INVALID_VALUE" })
  readonly followUp?: string;
}
