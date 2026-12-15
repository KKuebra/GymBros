import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppConfigModule } from "../../config/app-config.module";
import { DatabaseModule } from "../database.module";
import { parseDeleteUserArgs } from "./delete-user-args";
import { UserDeleter } from "./user-deleter";
import type { DeletionSummary } from "./user-deleter";

@Module({
  imports: [AppConfigModule, DatabaseModule],
  providers: [UserDeleter],
})
class DeleteUserModule {}

function report(verb: string, summary: DeletionSummary): void {
  // The e-mail is deliberately never printed (personal data).
  process.stdout.write(
    `${verb} user ${summary.userId}: ${summary.photos} photos, ` +
      `${summary.trainingPosts} training posts, ${summary.matches} matches.\n`,
  );
}

/** Operator tool: `npm run ops:delete-user -w @gymbro/api -- <email> (--dry-run | --confirm)`. */
async function main(): Promise<void> {
  const args = parseDeleteUserArgs(process.argv.slice(2));
  if (args.kind === "usage-error") {
    process.stderr.write(`${args.message}\n`);
    process.exitCode = 1;
    return;
  }
  const app = await NestFactory.createApplicationContext(DeleteUserModule, {
    logger: ["error", "warn"],
  });
  try {
    const deleter = app.get(UserDeleter);
    if (args.mode === "dry-run") {
      report("Dry run, would delete", await deleter.preview(args.email));
    } else {
      report("Deleted", await deleter.delete(args.email));
    }
  } finally {
    await app.close();
  }
}

// Rejects on failure (e.g. unknown account); Node then exits non-zero.
void main();
