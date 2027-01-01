import { Injectable } from "@nestjs/common";
import { VisibilityService } from "../visibility/visibility.service";
import { CommunityDays } from "./community-days";
import type { CommunityDay } from "./community-days";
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
    private readonly days: CommunityDays,
  ) {}

  now(): Date {
    return this.days.now();
  }

  /** The user's calendar day at `instant` (default: now), in the user's own zone. */
  communityDayOf(userId: string, instant = this.now()): Promise<CommunityDay> {
    return this.days.dayOf(userId, instant);
  }

  async requireComplete(userId: string): Promise<void> {
    if (!(await this.visibility.isComplete(userId)))
      throw new PostingOnboardingIncompleteError();
  }

  async hasPostedToday(userId: string): Promise<boolean> {
    const { day } = await this.communityDayOf(userId);
    return this.hasPostedOn(userId, day);
  }

  hasPostedOn(userId: string, day: string): Promise<boolean> {
    return this.repository.hasPostOn(userId, day);
  }

  async requirePostedOn(userId: string, day: string): Promise<void> {
    if (!(await this.hasPostedOn(userId, day))) throw new PostRequiredError();
  }

  /** The viewer plus everyone in the viewer's D39 scope. */
  async visibleAuthorIds(viewerId: string): Promise<string[]> {
    return [viewerId, ...(await this.visibility.listVisibleUserIds(viewerId))];
  }

  /** Own posts always; others' only if from the viewer's today, unlocked and in scope. */
  async canView(viewerId: string, post: PostRow): Promise<boolean> {
    if (post.authorId === viewerId) return true;
    const { day } = await this.communityDayOf(viewerId);
    if (post.day !== day) return false;
    if (!(await this.hasPostedOn(viewerId, day))) return false;
    return this.visibility.canSeeProfile(viewerId, post.authorId);
  }
}
