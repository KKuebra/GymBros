import { Module } from "@nestjs/common";
import { GymMembershipModule } from "../gym-membership/gym-membership.module";
import { LevelFormModule } from "../level-form/level-form.module";
import { ProfileModule } from "../profile/profile.module";
import { AccountController } from "./account.controller";
import { AccountDeletionModule } from "./account-deletion.module";
import { AccountRepository } from "./account.repository";
import { AccountService } from "./account.service";
import { OnboardingService } from "./onboarding.service";
import { SelfDeletionService } from "./self-deletion.service";
import { SignUpPolicy } from "./sign-up-policy";
import { TermsService } from "./terms.service";
import { CodeStore } from "./code-store";
import { VerificationService } from "./verification.service";
import { MeController } from "./me.controller";

@Module({
  imports: [
    AccountDeletionModule,
    GymMembershipModule,
    LevelFormModule,
    ProfileModule,
  ],
  controllers: [AccountController, MeController],
  providers: [
    AccountRepository,
    AccountService,
    CodeStore,
    OnboardingService,
    SelfDeletionService,
    SignUpPolicy,
    TermsService,
    VerificationService,
  ],
})
export class AccountModule {}
