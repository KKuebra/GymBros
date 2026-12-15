import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PrismaService } from "../src/database/prisma.service";
import {
  UserDeleter,
  UserNotFoundError,
} from "../src/database/ops/user-deleter";
import { AppConfigModule } from "../src/config/app-config.module";
import { DatabaseModule } from "../src/database/database.module";

// Runs against the real PostgreSQL from DATABASE_URL.
describe("delete-user tool (integration)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mediaRoot: string;

  beforeAll(async () => {
    // The media folder from test/integration-env.ts; ConfigModule has read it already.
    mediaRoot = resolve(process.env.MEDIA_ROOT ?? ".media-test");
    const moduleRef = await Test.createTestingModule({
      imports: [AppConfigModule, DatabaseModule],
      providers: [UserDeleter],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
    await rm(mediaRoot, { recursive: true, force: true });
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
    return { id: user.id, email };
  }

  async function addPhoto(ownerId: string): Promise<string> {
    const media = await prisma.media.create({
      data: {
        ownerUserId: ownerId,
        purpose: "profile_photo",
        width: 10,
        height: 10,
      },
    });
    await mkdir(join(mediaRoot, ownerId), { recursive: true });
    await writeFile(join(mediaRoot, ownerId, `${media.id}.full.jpg`), "x");
    await prisma.profile.create({
      data: { userId: ownerId, displayName: "Ops", photoMediaId: media.id },
    });
    return media.id;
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

  it("removes the account, its rows, its matches and its photo files", async () => {
    const leaving = await createUser();
    const staying = await createUser();
    await addPhoto(leaving.id);
    const matchId = await matchWith(leaving.id, staying.id);

    const summary = await app.get(UserDeleter).delete(leaving.email);

    expect(summary).toMatchObject({
      userId: leaving.id,
      photos: 1,
      matches: 1,
    });
    expect(
      await prisma.user.findUnique({ where: { id: leaving.id } }),
    ).toBeNull();
    expect(
      await prisma.media.count({ where: { ownerUserId: leaving.id } }),
    ).toBe(0);
    expect(
      await prisma.match.findUnique({ where: { id: matchId } }),
    ).toBeNull();
    expect(existsSync(join(mediaRoot, leaving.id))).toBe(false);
    expect(
      await prisma.user.findUnique({ where: { id: staying.id } }),
    ).not.toBeNull();
  });

  it("changes nothing in a dry run", async () => {
    const user = await createUser();
    await addPhoto(user.id);

    const summary = await app.get(UserDeleter).preview(user.email);

    expect(summary).toMatchObject({ userId: user.id, photos: 1 });
    expect(
      await prisma.user.findUnique({ where: { id: user.id } }),
    ).not.toBeNull();
    expect(existsSync(join(mediaRoot, user.id))).toBe(true);
  });

  it("fails for an unknown e-mail without repeating it", async () => {
    const email = "nobody@ops.test";
    const attempt = app.get(UserDeleter).delete(email);

    await expect(attempt).rejects.toThrow(UserNotFoundError);
    await expect(attempt).rejects.not.toThrow(email);
  });
});
