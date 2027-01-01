import { Injectable } from "@nestjs/common";
import { Clock } from "../../common/time/clock";
import { VisibilityService } from "../visibility/visibility.service";
import { postDayOf } from "./domain/post-day";
import {
  PostRequiredError,
  PostingOnboardingIncompleteError,
} from "./domain/post-errors";
import { TrainingPostsRepository } from "./training-posts.repository";
import type { PostRow } from "./training-posts.repository";

/**
 * Who may see which post and when: the day lock (you see today's posts of
 * others only after posting yourself today) on top of the D39 visibility
 * scope. The one place for these rules; feed and image delivery both ask it.
 */
@Injectable()
export class PostAccess {
  constructor(
    private readonly repository: TrainingPostsRepository,
    private readonly visibility: VisibilityService,
    private readonly clock: Clock,
  ) {}

  now(): Date {
    return this.clock.now();
  }

  today(): string {
    return postDayOf(this.clock.now());
  }

  async requireComplete(userId: string): Promise<void> {
    if (!(await this.visibility.isComplete(userId)))
      throw new PostingOnboardingIncompleteError();
  }

  hasPostedToday(userId: string): Promise<boolean> {
    return this.repository.hasPostOn(userId, this.today());
  }

  async requirePostedToday(userId: string): Promise<void> {
    if (!(await this.hasPostedToday(userId))) throw new PostRequiredError();
  }

  /** The viewer plus everyone in the viewer's D39 scope. */
  async visibleAuthorIds(viewerId: string): Promise<string[]> {
    return [viewerId, ...(await this.visibility.listVisibleUserIds(viewerId))];
  }

  /** Own posts always; others' only if from today, unlocked and in scope. */
  async canView(viewerId: string, post: PostRow): Promise<boolean> {
    if (post.authorId === viewerId) return true;
    const today = this.today();
    if (post.day !== today) return false;
    if (!(await this.repository.hasPostOn(viewerId, today))) return false;
    return this.visibility.canSeeProfile(viewerId, post.authorId);
  }
}
