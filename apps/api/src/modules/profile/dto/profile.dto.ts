import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import {
  DISPLAY_NAME_MAX_LENGTH,
  PROFILE_TEXT_MAX_LENGTH,
  SEEKING_FOCUS_MAX_COUNT,
  SPORT_IDS,
} from "@gymbro/shared";
import type { SportId, UpdateProfileRequest } from "@gymbro/shared";

const NO_CONTROL_CHARACTERS = /^[^\p{C}]+$/u;
const MAX_ID_LENGTH = 64;

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === "string" ? value.trim() : value;

/** Trims; a blank text becomes `null`, which clears it. */
const trimToNull = ({ value }: { value: unknown }): unknown => {
  const trimmed = trim({ value });
  return trimmed === "" ? null : trimmed;
};

class DisplayNameFields {
  @Transform(trim)
  @IsString({ message: "REQUIRED" })
  @IsNotEmpty({ message: "REQUIRED" })
  @MaxLength(DISPLAY_NAME_MAX_LENGTH, { message: "TOO_LONG" })
  @Matches(NO_CONTROL_CHARACTERS, { message: "INVALID_CHARACTERS" })
  readonly displayName!: string;
}

/** Text part of the multipart `POST /v1/me/profile`. */
export class CreateProfileDto extends DisplayNameFields {}

class SeekingFocusDto {
  @IsIn(SPORT_IDS, { message: "INVALID_VALUE" })
  readonly sportId!: SportId;

  /** Absent and `null` both mean "all disciplines"; the catalogue is checked in the domain. */
  @IsOptional()
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(MAX_ID_LENGTH, { message: "INVALID_VALUE" })
  readonly disciplineId?: string | null;
}

/** Absent = unchanged, `null` text = cleared. Texts are trimmed, a blank text clears. */
export class UpdateProfileDto {
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trim)
  @IsString({ message: "REQUIRED" })
  @IsNotEmpty({ message: "REQUIRED" })
  @MaxLength(DISPLAY_NAME_MAX_LENGTH, { message: "TOO_LONG" })
  @Matches(NO_CONTROL_CHARACTERS, { message: "INVALID_CHARACTERS" })
  readonly displayName?: string;

  @IsOptional()
  @Transform(trimToNull)
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(PROFILE_TEXT_MAX_LENGTH, { message: "TOO_LONG" })
  @Matches(NO_CONTROL_CHARACTERS, { message: "INVALID_CHARACTERS" })
  readonly strengthText?: string | null;

  @IsOptional()
  @Transform(trimToNull)
  @IsString({ message: "INVALID_VALUE" })
  @MaxLength(PROFILE_TEXT_MAX_LENGTH, { message: "TOO_LONG" })
  @Matches(NO_CONTROL_CHARACTERS, { message: "INVALID_CHARACTERS" })
  readonly seekingText?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray({ message: "INVALID_VALUE" })
  @ArrayMaxSize(SEEKING_FOCUS_MAX_COUNT, { message: "TOO_MANY" })
  @ValidateNested({ each: true })
  @Type(() => SeekingFocusDto)
  readonly seekingFocus?: SeekingFocusDto[];
}

/** Maps the validated body to the contract: only the sent fields, absent disciplines as `null`. */
export function toUpdateRequest(dto: UpdateProfileDto): UpdateProfileRequest {
  return {
    ...(dto.displayName === undefined ? {} : { displayName: dto.displayName }),
    ...(dto.strengthText === undefined
      ? {}
      : { strengthText: dto.strengthText }),
    ...(dto.seekingText === undefined ? {} : { seekingText: dto.seekingText }),
    ...(dto.seekingFocus === undefined
      ? {}
      : {
          seekingFocus: dto.seekingFocus.map((focus) => ({
            sportId: focus.sportId,
            disciplineId: focus.disciplineId ?? null,
          })),
        }),
  };
}
