import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { AccessTokenGuard } from "../../common/auth/access-token.guard";
import { AccessTokenVerifier } from "../../common/auth/access-token.verifier";
import { SessionStatusReader } from "../../common/auth/session-status-reader";
import type { EnvironmentVariables } from "../../config/environment";
import { AuthController } from "./auth.controller";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";
import { AuthSessionStatusReader } from "./session-status.reader";
import { TokenService } from "./token.service";

/**
 * Global because the access-token guard protects every module. Exports the
 * AuthService for the account module.
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        secret: config.get("JWT_SECRET", { infer: true }),
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthRepository,
    AuthService,
    TokenService,
    AccessTokenVerifier,
    { provide: SessionStatusReader, useClass: AuthSessionStatusReader },
    { provide: APP_GUARD, useClass: AccessTokenGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
