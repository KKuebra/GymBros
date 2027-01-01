import type { GymSearchRequest } from "@gymbro/shared";
import { checkSearchQuery } from "../domain/gym-input";
import { TrimmedText } from "./gym-field.decorators";

export class SearchGymsDto implements GymSearchRequest {
  @TrimmedText(checkSearchQuery)
  readonly query!: string;
}
