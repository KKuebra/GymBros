import { IsNotEmpty, IsString, MaxLength } from "class-validator";

const REFRESH_TOKEN_MAX_LENGTH = 256;

export class RefreshDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(REFRESH_TOKEN_MAX_LENGTH)
  readonly refreshToken!: string;
}
