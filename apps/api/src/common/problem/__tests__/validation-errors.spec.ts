import { ValidationError } from "class-validator";
import { toValidationFailedError } from "../validation-errors";

function failure(
  property: string,
  constraints: Record<string, string>,
  children: ValidationError[] = [],
): ValidationError {
  return Object.assign(new ValidationError(), {
    property,
    constraints,
    children,
  });
}

describe("toValidationFailedError", () => {
  it("uses an explicit code message as the field code", () => {
    const error = toValidationFailedError([
      failure("password", { minLength: "TOO_SHORT" }),
    ]);

    expect(error.fieldErrors).toEqual([
      { field: "password", code: "TOO_SHORT" },
    ]);
  });

  it("derives a code from the constraint when the message is prose", () => {
    const error = toValidationFailedError([
      failure("name", { maxLength: "name must be shorter" }),
    ]);

    expect(error.fieldErrors).toEqual([{ field: "name", code: "TOO_LONG" }]);
  });

  it("reports unknown properties as UNKNOWN_FIELD", () => {
    const error = toValidationFailedError([
      failure("extra", {
        whitelistValidation: "property extra should not exist",
      }),
    ]);

    expect(error.fieldErrors).toEqual([
      { field: "extra", code: "UNKNOWN_FIELD" },
    ]);
  });

  it("names nested array fields with their index", () => {
    const nested = failure("0", {}, [
      failure("level", { isIn: "INVALID_VALUE" }),
    ]);
    const error = toValidationFailedError([failure("ratings", {}, [nested])]);

    expect(error.fieldErrors).toEqual([
      { field: "ratings[0].level", code: "INVALID_VALUE" },
    ]);
  });

  it("falls back to INVALID_VALUE", () => {
    const error = toValidationFailedError([
      failure("x", { isString: "x must be a string" }),
    ]);

    expect(error.fieldErrors).toEqual([{ field: "x", code: "INVALID_VALUE" }]);
  });
});
