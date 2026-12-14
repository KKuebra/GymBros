import { Injectable } from "@nestjs/common";
import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { HttpRequest } from "../http/http-types";
import { UnauthenticatedError } from "../problem/domain-error";
import { AccessTokenVerifier } from "./access-token.verifier";
import { IS_PUBLIC_KEY } from "./public.decorator";
import type { RequestWithUser } from "./current-user.decorator";
import { SessionStatusReader } from "./session-status-reader";

const BEARER_PREFIX = "Bearer ";

/**
 * Global guard, deny by default: every endpoint needs a valid access token of
 * a live session unless it is marked `@Public()`.
 */
@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly verifier: AccessTokenVerifier,
    private readonly sessions: SessionStatusReader,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context
      .switchToHttp()
      .getRequest<HttpRequest & RequestWithUser>();
    const user = await this.authenticate(request);
    request.user = user;
    return true;
  }

  private async authenticate(request: HttpRequest) {
    const header = request.header("authorization");
    if (!header?.startsWith(BEARER_PREFIX)) throw new UnauthenticatedError();
    const user = await this.verifier.verify(header.slice(BEARER_PREFIX.length));
    if (!user) throw new UnauthenticatedError();
    const active = await this.sessions.isActive(user.userId, user.sessionId);
    if (!active) throw new UnauthenticatedError();
    return user;
  }
}
