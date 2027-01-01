import { IsString } from "class-validator";

/**
 * Body of `PUT /v1/me/terms-acceptance`. Blank and outdated values are domain
 * rules (`TermsService`); one decorator keeps it to one error per field.
 */
export class AcceptTermsDto {
  @IsString({ message: "REQUIRED" })
  readonly version!: string;
}
