import { IsNotEmpty, IsString, MaxLength } from "class-validator";
import { NormalizedEmail } from "../../../common/validation/normalized-email.decorator";

export const PASSWORD_MAX_LENGTH = 128;

export class SignInDto {
  @NormalizedEmail()
  readonly email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(PASSWORD_MAX_LENGTH, { message: "TOO_LONG" })
  readonly password!: string;
}
