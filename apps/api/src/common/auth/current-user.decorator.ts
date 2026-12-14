import { createParamDecorator } from "@nestjs/common";
import type { ExecutionContext } from "@nestjs/common";
import type { AuthenticatedUser } from "./authenticated-user";

export interface RequestWithUser {
  user?: AuthenticatedUser;
}

/** Injects the authenticated caller; only valid on non-public endpoints. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser | undefined =>
    context.switchToHttp().getRequest<RequestWithUser>().user,
);
