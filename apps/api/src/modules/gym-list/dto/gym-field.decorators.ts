import { applyDecorators } from "@nestjs/common";
import { Transform } from "class-transformer";
import { ValidateBy } from "class-validator";
import type { FieldCheck } from "../domain/gym-input";

const FALLBACK_CODE = "INVALID_VALUE";

/** Runs a domain check; its code becomes the message and thus the field error code. */
export const CheckedField = (check: FieldCheck): PropertyDecorator =>
  ValidateBy({
    name: "checkedField",
    validator: {
      validate: (value: unknown) => check(value) === undefined,
      defaultMessage: (args) => check(args?.value) ?? FALLBACK_CODE,
    },
  });

/** Text property: trimmed (the stored and searched form), then checked. */
export const TrimmedText = (check: FieldCheck): PropertyDecorator =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === "string" ? value.trim() : value,
    ),
    CheckedField(check),
  );
