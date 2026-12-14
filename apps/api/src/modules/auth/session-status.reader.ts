import { Injectable } from "@nestjs/common";
import { SessionStatusReader } from "../../common/auth/session-status-reader";
import { AuthService } from "./auth.service";

/** Binds the guard's session port to the auth module's live session check. */
@Injectable()
export class AuthSessionStatusReader extends SessionStatusReader {
  constructor(private readonly auth: AuthService) {
    super();
  }

  isActive(userId: string, sessionId: string): Promise<boolean> {
    return this.auth.isSessionActive(userId, sessionId);
  }
}
