import { rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { EnvironmentVariables } from "../../config/environment";
import { PrismaService } from "../prisma.service";

export interface DeletionSummary {
  readonly userId: string;
  readonly photos: number;
  readonly trainingPosts: number;
  readonly matches: number;
}

/** Thrown when no account has the given e-mail; the message does not repeat it. */
export class UserNotFoundError extends Error {
  constructor() {
    super("No account found for the given e-mail.");
    this.name = "UserNotFoundError";
  }
}

/**
 * Deletes one account with everything it owns (GDPR erasure, "forgot password").
 * Most rows go by `ON DELETE CASCADE`; matches the user belonged to are removed
 * explicitly, which also deletes the conversation with the other person.
 */
@Injectable()
export class UserDeleter {
  private readonly mediaRoot: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.mediaRoot = resolve(config.get("MEDIA_ROOT", { infer: true }));
  }

  /** What `delete` would remove; changes nothing. */
  async preview(email: string): Promise<DeletionSummary> {
    const userId = await this.requireUserId(email);
    return this.summarize(userId);
  }

  async delete(email: string): Promise<DeletionSummary> {
    const userId = await this.requireUserId(email);
    const summary = await this.summarize(userId);
    await this.prisma.$transaction([
      this.prisma.match.deleteMany({
        where: { members: { some: { userId } } },
      }),
      this.prisma.user.delete({ where: { id: userId } }),
    ]);
    // Files last: an orphaned file is better than a row pointing at a missing one.
    await rm(join(this.mediaRoot, userId), { recursive: true, force: true });
    return summary;
  }

  private async requireUserId(email: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (user === null) throw new UserNotFoundError();
    return user.id;
  }

  private async summarize(userId: string): Promise<DeletionSummary> {
    const [photos, trainingPosts, matches] = await Promise.all([
      this.prisma.media.count({ where: { ownerUserId: userId } }),
      this.prisma.trainingPost.count({ where: { authorId: userId } }),
      this.prisma.match.count({ where: { members: { some: { userId } } } }),
    ]);
    return { userId, photos, trainingPosts, matches };
  }
}
