import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

export interface PostRow {
  readonly id: string;
  readonly authorId: string;
  readonly mediaId: string;
  readonly caption: string | null;
  /** `YYYY-MM-DD`, in the author's time zone at posting time. */
  readonly day: string;
  readonly createdAt: Date;
}

export interface NewPost {
  readonly authorId: string;
  readonly mediaId: string;
  readonly caption: string | null;
  readonly day: string;
  readonly createdAt: Date;
}

const POST_SELECT = {
  id: true,
  authorId: true,
  mediaId: true,
  caption: true,
  postDay: true,
  createdAt: true,
} as const;

type SelectedPost = Omit<PostRow, "day"> & { postDay: Date };

function toRow({ postDay, ...rest }: SelectedPost): PostRow {
  return { ...rest, day: postDay.toISOString().slice(0, 10) };
}

/** A `date` column is exchanged as UTC midnight of that day. */
function dayToDate(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

@Injectable()
export class TrainingPostsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(post: NewPost): Promise<PostRow> {
    const row = await this.prisma.trainingPost.create({
      data: {
        authorId: post.authorId,
        mediaId: post.mediaId,
        caption: post.caption,
        postDay: dayToDate(post.day),
        createdAt: post.createdAt,
      },
      select: POST_SELECT,
    });
    return toRow(row);
  }

  async find(id: string): Promise<PostRow | null> {
    const row = await this.prisma.trainingPost.findUnique({
      where: { id },
      select: POST_SELECT,
    });
    return row === null ? null : toRow(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.trainingPost.deleteMany({ where: { id } });
  }

  async hasPostOn(authorId: string, day: string): Promise<boolean> {
    const count = await this.prisma.trainingPost.count({
      where: { authorId, postDay: dayToDate(day) },
      take: 1,
    });
    return count > 0;
  }

  /** Newest first; only the given authors. */
  async listForDay(
    day: string,
    authorIds: readonly string[],
    limit: number,
  ): Promise<PostRow[]> {
    const rows = await this.prisma.trainingPost.findMany({
      where: { postDay: dayToDate(day), authorId: { in: [...authorIds] } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
      select: POST_SELECT,
    });
    return rows.map(toRow);
  }

  async listByAuthor(authorId: string, limit: number): Promise<PostRow[]> {
    const rows = await this.prisma.trainingPost.findMany({
      where: { authorId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit,
      select: POST_SELECT,
    });
    return rows.map(toRow);
  }
}
