# Optional DTO fields that must reject `null`

## Question
How do we make a request field optional ("absent is fine") but still answer `400` for `null`,
with our RFC 9457 `{field, code}` error shape?

## Answer
- `@IsOptional()` from class-validator skips **all** validators when the value is `undefined`
  **or `null`**. Use it, and `null` silently counts as "absent".
- To accept only "absent", replace it with a `@ValidateIf` that checks for `undefined` only:

  ```ts
  @ValidateIf((_dto: SignUpDto, value: unknown) => value !== undefined)
  @IsIn(SUPPORTED_LOCALES, { message: "INVALID_VALUE" })
  readonly locale?: AppLocale;
  ```

- An explicit upper-case `message` becomes the error `code` through
  `toValidationFailedError` (`common/problem/validation-errors.ts`). You need no extra error path.
  The result is `400 VALIDATION_ERROR` with `{field: "locale", code: "INVALID_VALUE"}`.
- Do not add a `@Transform` (trim or lower-case) if the spec says "no trimming". `" en"` and `"EN"`
  must fail.
- Test the cases `null`, `""`, a number, a wrong case and surrounding spaces in a DTO unit test
  (`plainToInstance` + `validate`), not only through HTTP.

## Where it applies
- Any DTO with an optional field where `null` is not a valid value. First used for `SignUpDto.locale`
  in `apps/api/src/modules/account/dto/account.dto.ts`.

## Source
- class-validator README, "Conditional validation" (`@IsOptional` ignores `null` and `undefined`).
- GB-032 plan, "Risks"; test `account/__tests__/sign-up-dto.spec.ts`.

_Last confirmed: 2026-12-28 in GB-032_
