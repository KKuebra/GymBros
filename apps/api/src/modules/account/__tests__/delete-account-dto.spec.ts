import { ValidationPipe } from "@nestjs/common";
import type { ArgumentMetadata } from "@nestjs/common";
import { toValidationFailedError } from "../../../common/problem/validation-errors";
import { DeleteAccountDto } from "../dto/delete-account.dto";

// Same options as the global pipe in configure-app.ts.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: toValidationFailedError,
});
const BODY: ArgumentMetadata = { type: "body", metatype: DeleteAccountDto };

function validate(body: Record<string, unknown>): Promise<unknown> {
  return pipe.transform(body, BODY) as Promise<unknown>;
}

describe("DeleteAccountDto (AC-5)", () => {
  it.each([
    ["a missing password", {}, "REQUIRED"],
    ["an empty password", { password: "" }, "REQUIRED"],
    ["a null password", { password: null }, "REQUIRED"],
    ["a number", { password: 12345678 }, "REQUIRED"],
    ["an array", { password: ["Sup3rGeheim!"] }, "REQUIRED"],
    ["129 characters", { password: "a".repeat(129) }, "TOO_LONG"],
    ["129 emoji", { password: "💪".repeat(129) }, "TOO_LONG"],
  ])("rejects %s with exactly one error", async (_case, body, code) => {
    await expect(validate(body)).rejects.toMatchObject({
      fieldErrors: [{ field: "password", code }],
    });
  });

  it("rejects any other field", async () => {
    await expect(
      validate({ password: "Sup3rGeheim!", userId: "user-2" }),
    ).rejects.toMatchObject({
      fieldErrors: [{ field: "userId", code: "UNKNOWN_FIELD" }],
    });
  });

  it.each([
    ["128 characters", "a".repeat(128)],
    ["128 emoji (code points, not UTF-16 units)", "💪".repeat(128)],
    ["surrounding spaces, unchanged", " Sup3rGeheim! "],
  ])("accepts %s", async (_case, password) => {
    await expect(validate({ password })).resolves.toEqual({ password });
  });
});
