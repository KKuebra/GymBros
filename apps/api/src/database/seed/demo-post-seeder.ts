import { Injectable, Logger } from "@nestjs/common";
import { TrainingPostsService } from "../../modules/training-posts/training-posts.service";
import { DEMO_USERS } from "./demo-data";
import { createDemoPostPhoto } from "./demo-photo";
import { DEMO_POSTS } from "./demo-posts";
import { DemoAccounts } from "./demo-seeder";

/**
 * Gives a few demo users a post for today (in the time zone of their gym), so
 * the community feed has content after unlocking. Idempotent per day: users who
 * already posted today are skipped. Run again each day
 * (`npm run demo:refresh-posts`).
 */
@Injectable()
export class DemoPostSeeder {
  private readonly logger = new Logger(DemoPostSeeder.name);

  constructor(
    private readonly accounts: DemoAccounts,
    private readonly posts: TrainingPostsService,
  ) {}

  async seedToday(): Promise<number> {
    let created = 0;
    for (const post of DEMO_POSTS) {
      const demo = DEMO_USERS.find((user) => user.email === post.email);
      const userId = demo && (await this.accounts.findUserId(demo));
      if (!userId || (await this.posts.hasPostedToday(userId))) continue;
      const photo = await createDemoPostPhoto(post.headline, post.color);
      await this.posts.create(userId, photo, post.caption ?? undefined);
      created += 1;
    }
    this.logger.log(`Created ${created} demo posts for today.`);
    return created;
  }
}
