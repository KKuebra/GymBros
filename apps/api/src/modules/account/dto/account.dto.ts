import { SUPPORTED_LOCALES } from "@gymbro/shared";
import type { AppLocale } from "@gymbro/shared";
import {
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from "class-validator";
import { NormalizedEmail } from "../../../common/validation/normalized-email.decorator";
import { PASSWORD_MAX_LENGTH } from "../../auth/dto/sign-in.dto";

const PASSWORD_MIN_LENGTH = 8;
const TERMS_VERSION_MAX_LENGTH = 64;

export class SignUpDto {
  @NormalizedEmail()
  readonly email!: string;

  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: "TOO_SHORT" })
  @MaxLength(PASSWORD_MAX_LENGTH, { message: "TOO_LONG" })
  readonly password!: string;

  @IsString({ message: "INVALID_DATE" })
  readonly birthDate!: string;

  @IsString({ message: "TERMS_NOT_ACCEPTED" })
  @MaxLength(TERMS_VERSION_MAX_LENGTH, { message: "TERMS_VERSION_OUTDATED" })
  readonly acceptedTermsVersion!: string;

  /** Optional; `null` is rejected (`@IsOptional()` would let it through). No trimming. */
  @ValidateIf((_dto: SignUpDto, value: unknown) => value !== undefined)
  @IsIn(SUPPORTED_LOCALES, { message: "INVALID_VALUE" })
  readonly locale?: AppLocale;
}

export class VerifyEmailDto {
  @NormalizedEmail()
  readonly email!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{6}$/, { message: "CODE_INVALID" })
  readonly code!: string;
}

export class ResendCodeDto {
  @NormalizedEmail()
  readonly email!: string;
}
