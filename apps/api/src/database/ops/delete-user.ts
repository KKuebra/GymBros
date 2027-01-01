import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppConfigModule } from "../../config/app-config.module";
import { AccountDeletionModule } from "../../modules/account/account-deletion.module";
import { AccountDeletionService } from "../../modules/account/account-deletion.service";
import { DatabaseModule } from "../database.module";
import { parseDeleteUserArgs } from "./delete-user-args";
import { runDeleteUser } from "./run-delete-user";

@Module({ imports: [AppConfigModule, DatabaseModule, AccountDeletionModule] })
class DeleteUserModule {}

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
    const line = await runDeleteUser(app.get(AccountDeletionService), args);
    process.stdout.write(`${line}\n`);
  } finally {
    await app.close();
  }
}

// Rejects on failure (e.g. unknown account); Node then exits non-zero.
void main();
