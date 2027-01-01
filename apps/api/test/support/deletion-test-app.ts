import { createHash, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { INestApplication, LoggerService } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { Client } from "pg";
import request from "supertest";
import type { App } from "supertest/types";
import { CURRENT_TERMS_VERSION } from "@gymbro/shared";
import type { MeResponse, SwipeResponse, TokenPair } from "@gymbro/shared";
import { AppModule } from "../../src/app.module";
import { Mailer } from "../../src/common/mail/mailer";
import type { MailMessage } from "../../src/common/mail/mailer";
import { Clock } from "../../src/common/time/clock";
import { configureApp } from "../../src/configure-app";
import {
  createDemoPhoto,
  createDemoPostPhoto,
} from "../../src/database/seed/demo-photo";
import { MediaStorage } from "../../src/modules/media/media-storage";

export const PASSWORD = "Sup3rGeheim!";
export const DELETION_PATH = "/v1/me/deletion";

const PNG = { filename: "photo.png", contentType: "image/png" };

/** Every table with rows of a user; `$1` is the user id. Counted with raw SQL (AC-1). */
const OWNED_ROWS: Readonly<Record<string, string>> = {
  users: "id = $1",
  refresh_tokens: "user_id = $1",
  one_time_codes: "user_id = $1",
  gym_memberships: "user_id = $1",
  level_assessments: "user_id = $1",
  profiles: "user_id = $1",
  profile_seeking_focus: "user_id = $1",
  media: "owner_user_id = $1",
  swipe_decisions: "swiper_id = $1 OR target_id = $1",
  match_members: "user_id = $1",
  matches: "id IN (SELECT match_id FROM match_members WHERE user_id = $1)",
  messages:
    "sender_id = $1 OR match_id IN (SELECT match_id FROM match_members WHERE user_id = $1)",
  training_posts: "author_id = $1",
  training_goals: "user_id = $1",
  deck_filters: "user_id = $1",
  gyms: "created_by_user_id = $1",
};

/** Table name -> the user's rows as JSON text. */
export type OwnedRows = Readonly<Record<string, readonly string[]>>;

export interface Member {
  readonly userId: string;
  readonly email: string;
  readonly displayName: string;
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly auth: { readonly Authorization: string };
}

class CapturingMailer extends Mailer {
  private readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }

  codeFor(email: string): string {
    const mail = this.sent.findLast((message) => message.to === email);
    return /\d{6}/.exec(mail?.text ?? "")?.[0] ?? "";
  }
}

/** Real time plus an offset: a frozen clock would fall behind the database's now(). */
class OffsetClock extends Clock {
  private offsetMs = 0;

  now(): Date {
    return new Date(Date.now() + this.offsetMs);
  }

  advance(ms: number): void {
    this.offsetMs += ms;
  }
}

/** Keeps every log line as text so a test can search it. */
class CapturingLogger implements LoggerService {
  readonly lines: string[] = [];

  log(...args: unknown[]): void {
    this.capture(args);
  }
  error(...args: unknown[]): void {
    this.capture(args);
  }
  warn(...args: unknown[]): void {
    this.capture(args);
  }
  debug(...args: unknown[]): void {
    this.capture(args);
  }
  verbose(...args: unknown[]): void {
    this.capture(args);
  }
  fatal(...args: unknown[]): void {
    this.capture(args);
  }

  private capture(args: unknown[]): void {
    this.lines.push(args.map((arg) => JSON.stringify(arg)).join(" "));
  }
}

export function countRows(rows: OwnedRows): Record<string, number> {
  return Object.fromEntries(
    Object.entries(rows).map(([table, list]) => [table, list.length]),
  );
}

/** The expected `countRows` of a deleted account. */
export const NO_ROWS: Readonly<Record<string, number>> = Object.fromEntries(
  Object.keys(OWNED_ROWS).map((table) => [table, 0]),
);

/** The whole API with fixtures for account deletion: temp media folder, movable clock. */
export class DeletionTestApp {
  app!: INestApplication<App>;
  mediaRoot!: string;
  readonly db = new Client({ connectionString: process.env.DATABASE_URL });
  readonly clock = new OffsetClock();
  readonly logger = new CapturingLogger();
  private readonly mailer = new CapturingMailer();
  private readonly tag = `GB034 ${randomUUID().slice(0, 8)}`;
  private readonly userIds: string[] = [];
  private readonly deletionResponses: string[] = [];
  private readonly secrets = new Set([PASSWORD, this.tag]);
  private gymId = "";

  async start(): Promise<void> {
    this.mediaRoot = await mkdtemp(join(tmpdir(), "gb034-media-"));
    const config = { get: () => this.mediaRoot };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue(this.mailer)
      .overrideProvider(Clock)
      .useValue(this.clock)
      .overrideProvider(MediaStorage)
      .useValue(
        new MediaStorage(
          config as unknown as ConstructorParameters<typeof MediaStorage>[0],
        ),
      )
      .compile();
    this.app = moduleRef.createNestApplication();
    this.app.useLogger(this.logger);
    configureApp(this.app);
    // Listening (not only init) so parallel supertest calls share one port.
    await this.app.listen(0);
    await this.db.connect();
    this.gymId = await this.insertGym("Gym", null);
  }

  async stop(): Promise<void> {
    await this.db.query("DELETE FROM users WHERE id = ANY($1::uuid[])", [
      this.userIds,
    ]);
    await this.db.query("DELETE FROM gyms WHERE name LIKE $1", [
      `${this.tag}%`,
    ]);
    await this.db.end();
    await this.app.close();
    await rm(this.mediaRoot, { recursive: true, force: true });
  }

  http(): ReturnType<typeof request> {
    return request(this.app.getHttpServer());
  }

  /** Signs up and verifies over HTTP, so the member has real tokens. */
  async register(
    label: string,
    email = `gb034-${randomUUID().slice(0, 8)}@deletion.test`,
  ): Promise<Member> {
    await this.http()
      .post("/v1/accounts")
      .send({
        email,
        password: PASSWORD,
        birthDate: "1990-05-01",
        acceptedTermsVersion: CURRENT_TERMS_VERSION,
      })
      .expect(202);
    const verified = await this.http()
      .post("/v1/accounts/email-verification")
      .send({ email, code: this.mailer.codeFor(email) })
      .expect(200);
    const tokens = this.rememberTokens(verified.body as TokenPair);
    const auth = { Authorization: `Bearer ${tokens.accessToken}` };
    const me = await this.http().get("/v1/me").set(auth).expect(200);
    const { userId } = me.body as MeResponse;
    this.userIds.push(userId);
    const displayName = `${label}-${randomUUID().slice(0, 8)}`;
    await this.rememberPersonalData(userId, email, displayName);
    return { userId, email, displayName, ...tokens, auth };
  }

  /** A further session of the member, in its own refresh-token family. */
  async signInAgain(member: Member): Promise<TokenPair> {
    const session = await this.http()
      .post("/v1/auth/sessions")
      .send({ email: member.email, password: PASSWORD })
      .expect(200);
    return this.rememberTokens(session.body as TokenPair);
  }

  /** Gym, level, profile with photo: the member is visible to others in the gym. */
  async onboard({ auth, displayName }: Member): Promise<void> {
    await this.http()
      .put("/v1/me/gym-membership")
      .set(auth)
      .send({ gymId: this.gymId, hasWellpass: false })
      .expect(200);
    await this.http()
      .post("/v1/me/level-assessments")
      .set(auth)
      .send({
        sportId: "fitness",
        answers: ["fitness.q1.2", "fitness.q2.2", "fitness.q3.2"],
      })
      .expect(200);
    await this.http()
      .post("/v1/me/profile")
      .set(auth)
      .field("displayName", displayName)
      .attach("photo", await createDemoPhoto("X", "#336699"), PNG)
      .expect(201);
  }

  /** A member with every kind of data that does not need a second person. */
  async registerWithData(label: string): Promise<Member> {
    const member = await this.register(label);
    await this.onboard(member);
    await this.addPreferences(member);
    await this.http()
      .post("/v1/training-posts")
      .set(member.auth)
      .attach("photo", await createDemoPostPhoto("GB034", "#993333"), PNG)
      .expect(201);
    await this.insertGym(`Pending ${label}`, member.userId);
    await this.db.query(
      `INSERT INTO one_time_codes (user_id, purpose, code_hash, expires_at, updated_at)
       VALUES ($1, 'password_reset', 'test-only', now() + interval '1 hour', now())`,
      [member.userId],
    );
    return member;
  }

  /** Both like each other, then exchange three messages. Returns the match id. */
  async matchAndChat(first: Member, second: Member): Promise<string> {
    await this.swipe(first, second, "like");
    const { match } = await this.swipe(second, first, "like");
    const matchId = match?.matchId ?? "";
    for (const sender of [first, second, first]) {
      const body = `Geheime Nachricht ${randomUUID()}`;
      this.secrets.add(body);
      await this.http()
        .post(`/v1/matches/${matchId}/messages`)
        .set(sender.auth)
        .send({ clientMessageId: randomUUID(), body })
        .expect(201);
    }
    return matchId;
  }

  async swipe(
    from: Member,
    to: Member,
    decision: "like" | "skip",
  ): Promise<SwipeResponse> {
    const response = await this.http()
      .post("/v1/swipes")
      .set(from.auth)
      .send({ targetUserId: to.userId, decision })
      .expect(201);
    return response.body as SwipeResponse;
  }

  /** `POST /v1/me/deletion`; the response is kept for the privacy check (AC-14). */
  async requestDeletion(
    headers: Readonly<Record<string, string>>,
    body: object = { password: PASSWORD },
  ): Promise<request.Response> {
    if ("password" in body && typeof body.password === "string") {
      // Wrong passwords must not leak either; "" would match every text.
      if (body.password !== "") this.secrets.add(body.password);
    }
    const response = await this.http()
      .post(DELETION_PATH)
      .set(headers)
      .send(body);
    this.deletionResponses.push(
      `${JSON.stringify(response.headers)} ${response.text}`,
    );
    return response;
  }

  async rowsOf(userId: string): Promise<OwnedRows> {
    const rows: Record<string, string[]> = {};
    for (const [table, condition] of Object.entries(OWNED_ROWS)) {
      const result = await this.db.query<{ content: string }>(
        `SELECT to_jsonb(t)::text AS content FROM ${table} t WHERE ${condition} ORDER BY 1`,
        [userId],
      );
      rows[table] = result.rows.map((row) => row.content);
    }
    return rows;
  }

  /** File name -> content hash; empty when the member has no folder. */
  async filesOf(userId: string): Promise<Record<string, string>> {
    const folder = join(this.mediaRoot, userId);
    if (!existsSync(folder)) return {};
    const files: Record<string, string> = {};
    for (const name of (await readdir(folder)).sort()) {
      const content = await readFile(join(folder, name));
      files[name] = createHash("sha256").update(content).digest("hex");
    }
    return files;
  }

  hasMediaFolder(userId: string): boolean {
    return existsSync(join(this.mediaRoot, userId));
  }

  /** Log lines of one event about one user. */
  eventsOf(event: string, userId: string): string[] {
    return this.logger.lines.filter(
      (line) => line.includes(event) && line.includes(userId),
    );
  }

  /** Log lines and deletion responses that contain personal data or credentials. */
  leaks(): string[] {
    const secrets = [...this.secrets];
    return [...this.logger.lines, ...this.deletionResponses].filter((text) =>
      secrets.some((secret) => text.includes(secret)),
    );
  }

  private async addPreferences({ auth }: Member): Promise<void> {
    await this.http()
      .patch("/v1/me/profile")
      .set(auth)
      .send({ seekingFocus: [{ sportId: "fitness" }] })
      .expect(200);
    await this.http()
      .put("/v1/me/training-goals")
      .set(auth)
      .send({ goals: ["strength"] })
      .expect(200);
    await this.http()
      .put("/v1/me/deck-filter")
      .set(auth)
      .send({ sportIds: ["fitness"] })
      .expect(200);
  }

  /** A curated gym, or a pending one when it has a creator. */
  private async insertGym(
    label: string,
    createdBy: string | null,
  ): Promise<string> {
    const result = await this.db.query<{ id: string }>(
      `INSERT INTO gyms (name, city, country_code, source, status, created_by_user_id, updated_at)
       VALUES ($1, 'Teststadt', 'DE', $2, $3, $4, now())
       RETURNING id::text AS id`,
      [
        `${this.tag} ${label}`,
        createdBy ? "user" : "curated",
        createdBy ? "pending" : "active",
        createdBy,
      ],
    );
    return result.rows[0]?.id ?? "";
  }

  private rememberTokens(tokens: TokenPair): TokenPair {
    this.secrets.add(tokens.accessToken);
    this.secrets.add(tokens.refreshToken);
    return tokens;
  }

  private async rememberPersonalData(
    userId: string,
    email: string,
    displayName: string,
  ): Promise<void> {
    const result = await this.db.query<{ hash: string }>(
      "SELECT password_hash AS hash FROM users WHERE id = $1",
      [userId],
    );
    for (const row of result.rows) this.secrets.add(row.hash);
    this.secrets.add(email);
    this.secrets.add(displayName);
  }
}
