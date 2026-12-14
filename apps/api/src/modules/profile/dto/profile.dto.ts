import { Transform } from "class-transformer";
import { IsNotEmpty, IsString, Matches, MaxLength } from "class-validator";
import { DISPLAY_NAME_MAX_LENGTH } from "@gymbro/shared";

const NO_CONTROL_CHARACTERS = /^[^\p{C}]+$/u;

class DisplayNameFields {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim() : value,
  )
  @IsString({ message: "REQUIRED" })
  @IsNotEmpty({ message: "REQUIRED" })
  @MaxLength(DISPLAY_NAME_MAX_LENGTH, { message: "TOO_LONG" })
  @Matches(NO_CONTROL_CHARACTERS, { message: "INVALID_CHARACTERS" })
  readonly displayName!: string;
}

/** Text part of the multipart `POST /v1/me/profile`. */
export class CreateProfileDto extends DisplayNameFields {}

export class UpdateDisplayNameDto extends DisplayNameFields {}
