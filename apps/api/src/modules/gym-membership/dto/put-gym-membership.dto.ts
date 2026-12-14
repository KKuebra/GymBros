import { IsBoolean, IsUUID } from "class-validator";

export class PutGymMembershipDto {
  @IsUUID(undefined, { message: "INVALID_FORMAT" })
  readonly gymId!: string;

  @IsBoolean({ message: "REQUIRED" })
  readonly hasWellpass!: boolean;
}
