import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { AppConfigModule } from "../src/config/app-config.module";
import { DatabaseModule } from "../src/database/database.module";
import type { DeleteUserMode } from "../src/database/ops/delete-user-args";
import {
  runDeleteUser,
  UserNotFoundError,
} from "../src/database/ops/run-delete-user";
import { PrismaService } from "../src/database/prisma.service";
import { AccountDeletionModule } from "../src/modules/account/account-deletion.module";
import { AccountDeletionService } from "../src/modules/account/account-deletion.service";

// Runs against the real PostgreSQL from DATABASE_URL.
describe("delete-user tool (integration)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mediaRoot: string;
  const userIds: string[] = [];

  beforeAll(async () => {
    // The media folder from test/integration-env.ts; ConfigModule has read it already.
    mediaRoot = resolve(process.env.MEDIA_ROOT ?? ".media-test");
    // The same modules as the CLI: it must work without AuthModule.
    const moduleRef = await Test.createTestingModule({
      imports: [AppConfigModule, DatabaseModule, AccountDeletionModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
    await rm(mediaRoot, { recursive: true, force: true });
  });

  const run = (email: string, mode: DeleteUserMode): Promise<string> =>
    runDeleteUser(app.get(AccountDeletionService), {
      kind: "run",
      email,
      mode,
    });

  async function createUser(): Promise<{ id: string; email: string }> {
    const email = `ops-${randomUUID().slice(0, 8)}@ops.test`;
    const now = new Date();
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: "$argon2id$test-only-hash",
        emailVerifiedAt: now,
        ageConfirmedAt: now,
        termsVersion: "test",
        termsAcceptedAt: now,
      },
    });
    userIds.push(user.id);
    return { id: user.id, email };
  }

  async function addMedia(ownerId: string, purpose: string): Promise<string> {
    const media = await prisma.media.create({
      data: { ownerUserId: ownerId, purpose, width: 10, height: 10 },
    });
    await mkdir(join(mediaRoot, ownerId), { recursive: true });
    await writeFile(join(mediaRoot, ownerId, `${media.id}.full.jpg`), "x");
    return media.id;
  }

  /** A profile with photo and one training post: two photos in total. */
  async function addContent(userId: string): Promise<void> {
    const photoMediaId = await addMedia(userId, "profile_photo");
    await prisma.profile.create({
      data: { userId, displayName: "Ops", photoMediaId },
    });
    const mediaId = await addMedia(userId, "training_post");
    await prisma.trainingPost.create({
      data: { authorId: userId, mediaId, postDay: new Date("2026-12-28") },
    });
  }

  async function matchWith(first: string, second: string): Promise<string> {
    const match = await prisma.match.create({
      data: {
        members: { create: [{ userId: first }, { userId: second }] },
      },
    });
    await prisma.message.create({
      data: {
        matchId: match.id,
        senderId: second,
        clientMessageId: randomUUID(),
        body: "hello",
      },
    });
    return match.id;
  }

  it("AC-15: --confirm removes the account, its rows, its matches and its files", async () => {
    const leaving = await createUser();
    const staying = await createUser();
    await addContent(leaving.id);
    await addContent(staying.id);
    const matchId = await matchWith(leaving.id, staying.id);

    const line = await run(leaving.email, "confirm");

    expect(line).toBe(
      `Deleted user ${leaving.id}: 2 photos, 1 training posts, 1 matches.`,
    );
    expect(
      await prisma.user.findUnique({ where: { id: leaving.id } }),
    ).toBeNull();
    expect(
      await prisma.media.count({ where: { ownerUserId: leaving.id } }),
    ).toBe(0);
    expect(
      await prisma.trainingPost.count({ where: { authorId: leaving.id } }),
    ).toBe(0);
    expect(
      await prisma.match.findUnique({ where: { id: matchId } }),
    ).toBeNull();
    expect(await prisma.message.count({ where: { matchId } })).toBe(0);
    expect(existsSync(join(mediaRoot, leaving.id))).toBe(false);
    expect(
      await prisma.profile.findUnique({ where: { userId: staying.id } }),
    ).not.toBeNull();
    expect(existsSync(join(mediaRoot, staying.id))).toBe(true);
  });

  it("AC-15: --dry-run prints the summary and changes nothing", async () => {
    const user = await createUser();
    await addContent(user.id);

    const line = await run(user.email, "dry-run");

    expect(line).toBe(
      `Dry run, would delete user ${user.id}: 2 photos, 1 training posts, 0 matches.`,
    );
    expect(
      await prisma.user.findUnique({ where: { id: user.id } }),
    ).not.toBeNull();
    expect(await prisma.media.count({ where: { ownerUserId: user.id } })).toBe(
      2,
    );
    expect(existsSync(join(mediaRoot, user.id))).toBe(true);
  });

  it.each<DeleteUserMode>(["dry-run", "confirm"])(
    "AC-15: fails for an unknown e-mail without repeating it (%s)",
    async (mode) => {
      const email = "nobody@ops.test";
      const attempt = run(email, mode);

      await expect(attempt).rejects.toThrow(UserNotFoundError);
      await expect(attempt).rejects.not.toThrow(email);
    },
  );
});
