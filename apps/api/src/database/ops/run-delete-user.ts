import type { DeletionSummary } from "../../modules/account/account-deletion.repository";
import type { AccountDeletionService } from "../../modules/account/account-deletion.service";
import type { DeleteUserArgs } from "./delete-user-args";

export type RunDeleteUserArgs = Extract<DeleteUserArgs, { kind: "run" }>;

/** Thrown when no account has the given e-mail; the message does not repeat it. */
export class UserNotFoundError extends Error {
  constructor() {
    super("No account found for the given e-mail.");
    this.name = "UserNotFoundError";
  }
}

// The e-mail is deliberately never part of the output (personal data).
function toOutputLine(verb: string, summary: DeletionSummary): string {
  return (
    `${verb} user ${summary.userId}: ${summary.photos} photos, ` +
    `${summary.trainingPosts} training posts, ${summary.matches} matches.`
  );
}

/** Previews or deletes the account with the given e-mail and returns the output line. */
export async function runDeleteUser(
  deletion: AccountDeletionService,
  args: RunDeleteUserArgs,
): Promise<string> {
  const userId = await deletion.findUserIdByEmail(args.email);
  if (userId === undefined) throw new UserNotFoundError();
  const isDryRun = args.mode === "dry-run";
  const summary = isDryRun
    ? await deletion.preview(userId)
    : await deletion.deleteUser(userId);
  if (!summary) throw new UserNotFoundError();
  return toOutputLine(isDryRun ? "Dry run, would delete" : "Deleted", summary);
}
