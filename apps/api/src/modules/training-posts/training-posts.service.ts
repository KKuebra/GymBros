import { Injectable } from "@nestjs/common";
import type { OwnPostsResponse, OwnTrainingPost } from "@gymbro/shared";
import { NotFoundError } from "../../common/problem/domain-error";
import type { MediaVariant } from "../media/domain/photo";
import { MediaService } from "../media/media.service";
import { toPostPhoto } from "./domain/post-photo";
import { PostAccess } from "./post-access";
import { TrainingPostsRepository } from "./training-posts.repository";
import type { PostRow } from "./training-posts.repository";

function toOwnPost(row: PostRow): OwnTrainingPost {
  return {
    id: row.id,
    day: row.day,
    caption: row.caption,
    createdAt: row.createdAt.toISOString(),
    photo: toPostPhoto(row.id),
  };
}

/** Creating, listing, deleting and serving training posts. */
@Injectable()
export class TrainingPostsService {
  constructor(
    private readonly repository: TrainingPostsRepository,
    private readonly media: MediaService,
    private readonly access: PostAccess,
  ) {}

  async create(
    userId: string,
    photo: Buffer,
    caption: string | undefined,
  ): Promise<OwnTrainingPost> {
    await this.access.requireComplete(userId);
    const now = this.access.now();
    const { day } = await this.access.communityDayOf(userId, now);
    const mediaId = await this.media.storePostPhoto(userId, photo);
    const row = await this.repository.create({
      authorId: userId,
      mediaId,
      caption: caption ?? null,
      day,
      createdAt: now,
    });
    return toOwnPost(row);
  }

  hasPostedToday(userId: string): Promise<boolean> {
    return this.access.hasPostedToday(userId);
  }

  async listOwn(userId: string, limit: number): Promise<OwnPostsResponse> {
    const { timeZone } = await this.access.communityDayOf(userId);
    const rows = await this.repository.listByAuthor(userId, limit);
    return { timeZone, items: rows.map(toOwnPost) };
  }

  /** Author only; other people's posts look like unknown ones. */
  async delete(userId: string, postId: string): Promise<void> {
    const post = await this.repository.find(postId);
    if (!post || post.authorId !== userId) throw new NotFoundError();
    await this.repository.delete(post.id);
    await this.media.remove(post.mediaId);
  }

  /** The image of a post, if this viewer may see the post right now. */
  async readImage(
    viewerId: string,
    postId: string,
    variant: MediaVariant,
  ): Promise<Buffer> {
    const post = await this.repository.find(postId);
    if (!post || !(await this.access.canView(viewerId, post)))
      throw new NotFoundError();
    const file = { id: post.mediaId, ownerUserId: post.authorId };
    return this.media.read(file, variant);
  }
}
