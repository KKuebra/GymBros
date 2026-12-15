import { ArrayMaxSize, ArrayUnique, IsArray, IsIn } from "class-validator";
import { TRAINING_GOALS } from "@gymbro/shared";
import type { TrainingGoal } from "@gymbro/shared";

export class PutTrainingGoalsDto {
  @IsArray({ message: "INVALID_VALUE" })
  @ArrayMaxSize(TRAINING_GOALS.length, { message: "DUPLICATE_GOAL" })
  @ArrayUnique({ message: "DUPLICATE_GOAL" })
  @IsIn(TRAINING_GOALS, { each: true, message: "INVALID_VALUE" })
  readonly goals!: TrainingGoal[];
}
