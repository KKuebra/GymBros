import { applyDecorators } from "@nestjs/common";
import { Transform } from "class-transformer";
import { IsEmail, MaxLength } from "class-validator";

export const EMAIL_MAX_LENGTH = 254;

/**
 * Email property: trimmed and lower-cased (the stored form), syntax check
 * only, at most 254 characters.
 */
export const NormalizedEmail = (): PropertyDecorator =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === "string" ? value.trim().toLowerCase() : value,
    ),
    MaxLength(EMAIL_MAX_LENGTH, { message: "TOO_LONG" }),
    IsEmail({}, { message: "INVALID_EMAIL" }),
  );
