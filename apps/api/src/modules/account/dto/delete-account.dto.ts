import type { DeleteAccountRequest } from "@gymbro/shared";
import { ValidateBy } from "class-validator";
import type { ValidationArguments } from "class-validator";
import { PASSWORD_MAX_LENGTH } from "../../auth/dto/sign-in.dto";

type PasswordErrorCode = "REQUIRED" | "TOO_LONG";

function passwordError(value: unknown): PasswordErrorCode | undefined {
  if (typeof value !== "string" || value === "") return "REQUIRED";
  // Code points, not UTF-16 units: an emoji counts once.
  return [...value].length > PASSWORD_MAX_LENGTH ? "TOO_LONG" : undefined;
}

/** One constraint instead of stacked decorators: exactly one error per invalid value. */
const CurrentPassword = (): PropertyDecorator =>
  ValidateBy({
    name: "currentPassword",
    validator: {
      validate: (value: unknown): boolean => passwordError(value) === undefined,
      defaultMessage: (args?: ValidationArguments): string =>
        passwordError(args?.value) ?? "REQUIRED",
    },
  });

/** Body of `POST /v1/me/deletion`. The password is not trimmed or changed. */
export class DeleteAccountDto implements DeleteAccountRequest {
  @CurrentPassword()
  readonly password!: string;
}
