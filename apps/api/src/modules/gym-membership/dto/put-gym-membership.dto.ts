import { IsBoolean, IsOptional, IsUUID } from "class-validator";

export class PutGymMembershipDto {
  /** Required unless `hasWellpass` is true; then it must be absent. */
  @IsOptional()
  @IsUUID(undefined, { message: "INVALID_FORMAT" })
  readonly gymId?: string;

  @IsBoolean({ message: "REQUIRED" })
  readonly hasWellpass!: boolean;
}
