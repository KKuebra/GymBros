import { Body, Controller, Delete, HttpCode, Post } from "@nestjs/common";
import type { TokenPair } from "@gymbro/shared";
import { CurrentUser } from "../../common/auth/current-user.decorator";
import type { AuthenticatedUser } from "../../common/auth/authenticated-user";
import { Public } from "../../common/auth/public.decorator";
import { AuthRateLimit } from "../../common/rate-limit/auth-rate-limit.decorator";
import { AuthService } from "./auth.service";
import { RefreshDto } from "./dto/refresh.dto";
import { SignInDto } from "./dto/sign-in.dto";

@Controller("auth/sessions")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @AuthRateLimit()
  @Post()
  @HttpCode(200)
  signIn(@Body() dto: SignInDto): Promise<TokenPair> {
    return this.auth.signIn(dto.email, dto.password);
  }

  @Public()
  @AuthRateLimit()
  @Post("refresh")
  @HttpCode(200)
  refresh(@Body() dto: RefreshDto): Promise<TokenPair> {
    return this.auth.refresh(dto.refreshToken);
  }

  @Delete("current")
  @HttpCode(204)
  async signOut(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.auth.signOut(user.sessionId);
  }
}
