import { Type } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from "class-validator";
import type { SwipeDecisionValue } from "@gymbro/shared";

const DECK_DEFAULT_LIMIT = 10;
const DECK_MAX_LIMIT = 20;
export const SWIPE_DECISIONS: readonly SwipeDecisionValue[] = ["like", "skip"];

export class DeckQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: "OUT_OF_RANGE" })
  @Min(1, { message: "OUT_OF_RANGE" })
  @Max(DECK_MAX_LIMIT, { message: "OUT_OF_RANGE" })
  readonly limit: number = DECK_DEFAULT_LIMIT;
}

export class SwipeDto {
  @IsUUID(undefined, { message: "INVALID_FORMAT" })
  readonly targetUserId!: string;

  @IsIn(SWIPE_DECISIONS, { message: "INVALID_VALUE" })
  readonly decision!: SwipeDecisionValue;
}
