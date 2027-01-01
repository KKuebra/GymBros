import { ValidationPipe } from "@nestjs/common";
import type { ArgumentMetadata } from "@nestjs/common";
import { ValidationFailedError } from "../../../common/problem/domain-error";
import { toValidationFailedError } from "../../../common/problem/validation-errors";
import { SignUpDto } from "../dto/account.dto";

// Same options as the global pipe in configure-app.ts.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: toValidationFailedError,
});
const BODY: ArgumentMetadata = { type: "body", metatype: SignUpDto };

const VALID_BODY = {
  email: "anna@example.test",
  password: "Sup3rGeheim!",
  birthDate: "1990-05-01",
  acceptedTermsVersion: "2026-12-draft",
};

function validate(body: Record<string, unknown>): Promise<unknown> {
  return pipe.transform(body, BODY) as Promise<unknown>;
}

describe("SignUpDto.locale", () => {
  it.each(["de", "en"])("accepts %p", async (locale) => {
    await expect(validate({ ...VALID_BODY, locale })).resolves.toMatchObject({
      locale,
    });
  });

  it("accepts a request without locale (old app builds)", async () => {
    const dto = (await validate(VALID_BODY)) as SignUpDto;

    expect(dto.locale).toBeUndefined();
  });

  it.each([["th"], ["EN"], ["en-US"], [""], [null], [1], [" en"], ["en "]])(
    "rejects %p with locale / INVALID_VALUE",
    async (locale) => {
      const result = validate({ ...VALID_BODY, locale });

      await expect(result).rejects.toBeInstanceOf(ValidationFailedError);
      await expect(result).rejects.toMatchObject({
        fieldErrors: [{ field: "locale", code: "INVALID_VALUE" }],
      });
    },
  );
});
