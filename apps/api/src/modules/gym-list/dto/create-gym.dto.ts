import type { CountryCode, CreateGymRequest } from "@gymbro/shared";
import {
  checkCountryCode,
  checkGymCity,
  checkGymName,
} from "../domain/gym-input";
import { CheckedField, TrimmedText } from "./gym-field.decorators";

export class CreateGymDto implements CreateGymRequest {
  @TrimmedText(checkGymName)
  readonly name!: string;

  @TrimmedText(checkGymCity)
  readonly city!: string;

  @CheckedField(checkCountryCode)
  readonly countryCode!: CountryCode;
}
