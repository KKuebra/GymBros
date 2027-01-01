import { Injectable } from "@nestjs/common";
import {
  UnauthenticatedError,
  ValidationFailedError,
} from "../../common/problem/domain-error";
import { AuthService } from "../auth/auth.service";
import { AccountDeletionService } from "./account-deletion.service";

/** A member deletes the own account, confirmed with the current password. */
@Injectable()
export class SelfDeletionService {
  constructor(
    private readonly auth: AuthService,
    private readonly deletion: AccountDeletionService,
  ) {}

  async deleteOwnAccount(
    userId: string,
    password: string,
    correlationId?: string,
  ): Promise<void> {
    const matches = await this.auth.verifyUserPassword(userId, password);
    if (matches === null) throw new UnauthenticatedError();
    if (!matches) {
      throw new ValidationFailedError([
        { field: "password", code: "WRONG_PASSWORD" },
      ]);
    }
    const deleted = await this.deletion.deleteUser(userId, correlationId);
    // A parallel request deleted the account first.
    if (!deleted) throw new UnauthenticatedError();
  }
}
