import { Injectable, Logger } from "@nestjs/common";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import { DEFAULT_LOCALE } from "../../common/locale/app-locale";
import { ConflictError } from "../../common/problem/domain-error";
import { AuthService } from "../../modules/auth/auth.service";
import { GymMembershipService } from "../../modules/gym-membership/gym-membership.service";
import { LevelFormService } from "../../modules/level-form/level-form.service";
import { ProfileService } from "../../modules/profile/profile.service";
import { TrainingGoalsService } from "../../modules/training-goals/training-goals.service";
import { SwipeService } from "../../modules/swipe/swipe.service";
import { VisibilityService } from "../../modules/visibility/visibility.service";
import { createDemoPhoto } from "./demo-photo";
import { DEMO_PASSWORD, DEMO_USERS } from "./demo-data";
import { toRequest } from "./demo-assessment-request";
import type { DemoUser } from "./demo-data";

interface SeededUser {
  readonly userId: string;
  readonly demo: DemoUser;
}

/** Gives a demo user a gym (or Wellpass), level assessments and a profile (the three onboarding steps). */
@Injectable()
export class DemoOnboarding {
  constructor(
    private readonly memberships: GymMembershipService,
    private readonly levelForm: LevelFormService,
    private readonly profiles: ProfileService,
  ) {}

  async complete(userId: string, demo: DemoUser): Promise<void> {
    await this.memberships.put(userId, {
      ...(demo.gym ? { gymId: demo.gym.id } : {}),
      hasWellpass: demo.gym === null,
    });
    for (const assessment of demo.assessments) {
      await this.levelForm.submit(userId, toRequest(assessment));
    }
    if (!(await this.profiles.hasProfile(userId))) {
      const photo = await createDemoPhoto(
        demo.displayName.charAt(0),
        demo.color,
      );
      await this.profiles.create(userId, demo.displayName, photo);
    }
    await this.profiles.update(userId, {
      strengthText: demo.strengthText,
      seekingFocus: demo.seekingFocus,
      seekingText: demo.seekingText,
    });
  }
}

/** Creates one verified demo user with a finished onboarding if missing. */
@Injectable()
export class DemoAccounts {
  constructor(
    private readonly auth: AuthService,
    private readonly onboarding: DemoOnboarding,
    private readonly trainingGoals: TrainingGoalsService,
  ) {}

  /** User id of an existing demo user, or undefined when the seed has not run yet. */
  async findUserId(demo: DemoUser): Promise<string | undefined> {
    return (await this.auth.findAccount(demo.email))?.userId;
  }

  /** User id for an e-mail address; fails with a clear message when there is no account. */
  async requireUserIdByEmail(email: string): Promise<string> {
    const account = await this.auth.findAccount(email);
    if (!account) throw new Error("No account found for the given e-mail.");
    return account.userId;
  }

  async ensure(demo: DemoUser): Promise<string> {
    const userId = await this.ensureVerifiedUser(demo.email);
    await this.onboarding.complete(userId, demo);
    await this.trainingGoals.put(userId, { goals: demo.goals });
    return userId;
  }

  private async ensureVerifiedUser(email: string): Promise<string> {
    const existing = await this.auth.findAccount(email);
    if (existing) return existing.userId;
    const outcome = await this.auth.registerUnverified({
      email,
      password: DEMO_PASSWORD,
      termsVersion: CURRENT_TERMS_VERSION,
      locale: DEFAULT_LOCALE,
    });
    if (outcome.kind === "already-verified")
      throw new Error("Demo user vanished while seeding.");
    await this.auth.markEmailVerified(outcome.userId);
    return outcome.userId;
  }
}

/**
 * Creates the demo users through the real services, so seeded data passes the
 * same rules as app data. Idempotent: run it again after you finished your own
 * onboarding to make the "likes everyone" users like you too.
 */
@Injectable()
export class DemoSeeder {
  private readonly logger = new Logger(DemoSeeder.name);

  constructor(
    private readonly accounts: DemoAccounts,
    private readonly swipes: SwipeService,
    private readonly visibility: VisibilityService,
  ) {}

  async seed(): Promise<void> {
    const users: SeededUser[] = [];
    for (const demo of DEMO_USERS) {
      users.push({ userId: await this.accounts.ensure(demo), demo });
    }
    for (const user of users.filter((seeded) => seeded.demo.likesEveryone)) {
      await this.likeVisible(user.userId, undefined);
    }
    this.logger.log(`Seeded ${users.length} demo users.`);
  }

  /**
   * Makes every "likes everyone" demo user like all users they can see now, e.g. a
   * person who finished onboarding after the seed ran. With `targetEmail` only
   * that account is liked (it must exist and have finished onboarding to be
   * visible). Dev tooling only.
   */
  async likeBack(targetEmail?: string): Promise<number> {
    const targetId =
      targetEmail === undefined
        ? undefined
        : await this.accounts.requireUserIdByEmail(targetEmail);
    let likers = 0;
    for (const demo of DEMO_USERS.filter((user) => user.likesEveryone)) {
      const userId = await this.accounts.findUserId(demo);
      if (userId === undefined) continue;
      await this.likeVisible(userId, targetId);
      likers += 1;
    }
    this.logger.log(`${likers} demo users now like everyone they can see.`);
    return likers;
  }

  private async likeVisible(
    userId: string,
    onlyTargetId: string | undefined,
  ): Promise<void> {
    const visible = await this.visibility.listVisibleUserIds(userId);
    const targets =
      onlyTargetId === undefined
        ? visible
        : visible.filter((id) => id === onlyTargetId);
    for (const targetId of targets) {
      await this.swipes
        .decide(userId, targetId, "like")
        .catch(ignoreAlreadyDecided);
    }
  }
}

function ignoreAlreadyDecided(error: unknown): void {
  if (!(error instanceof ConflictError)) throw error;
}
