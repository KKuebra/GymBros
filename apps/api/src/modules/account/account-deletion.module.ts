import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { AccountDeletionRepository } from "./account-deletion.repository";
import { AccountDeletionService } from "./account-deletion.service";

/** Apart from `AccountModule`, so the operator CLI can use it without the whole app. */
@Module({
  imports: [MediaModule],
  providers: [AccountDeletionRepository, AccountDeletionService],
  exports: [AccountDeletionService],
})
export class AccountDeletionModule {}
