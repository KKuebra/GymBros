import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";

interface IdRow {
  readonly id: string;
}

/** Reads what a viewer must not see from `blocks`, `personal_hides` and `auto_hides`. */
@Injectable()
export class ExclusionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Blocked in either direction, hidden by the viewer, or auto-hidden (maybe the viewer). */
  async listUserIds(viewerId: string): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<IdRow[]>`
      SELECT blocked_id::text AS id FROM blocks WHERE blocker_id = ${viewerId}::uuid
      UNION
      SELECT blocker_id::text FROM blocks WHERE blocked_id = ${viewerId}::uuid
      UNION
      SELECT subject_id::text FROM personal_hides
      WHERE viewer_id = ${viewerId}::uuid AND subject_type = 'user'
      UNION
      SELECT subject_id::text FROM auto_hides WHERE subject_type = 'user'`;
    return rows.map((row) => row.id);
  }

  /** Hidden by the viewer or auto-hidden, never the viewer's own posts. */
  async listPostIds(viewerId: string): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<IdRow[]>`
      SELECT hidden.id::text AS id
      FROM (
        SELECT subject_id AS id FROM personal_hides
        WHERE viewer_id = ${viewerId}::uuid AND subject_type = 'post'
        UNION
        SELECT subject_id FROM auto_hides WHERE subject_type = 'post'
      ) hidden
      WHERE NOT EXISTS (
        SELECT 1 FROM training_posts post
        WHERE post.id = hidden.id AND post.author_id = ${viewerId}::uuid
      )`;
    return rows.map((row) => row.id);
  }

  async listMessageIds(viewerId: string): Promise<string[]> {
    const rows = await this.prisma.personalHide.findMany({
      where: { viewerId, subjectType: "message" },
      select: { subjectId: true },
    });
    return rows.map((row) => row.subjectId);
  }
}
