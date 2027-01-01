import { randomUUID } from "node:crypto";
import { JwtService } from "@nestjs/jwt";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { Response } from "supertest";
import {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from "../src/common/auth/access-token.verifier";
import { AuthService } from "../src/modules/auth/auth.service";
import { MediaService } from "../src/modules/media/media.service";
import {
  countRows,
  DeletionTestApp,
  NO_ROWS,
  PASSWORD,
} from "./support/deletion-test-app";
import type { Member } from "./support/deletion-test-app";

// Argon2, photo encoding and many requests per fixture.
jest.setTimeout(60_000);

const WINDOW_SECONDS = 900;
const MAX_DURATION_MS = 5000;
const FAULT = "gb034_fail_user_delete";

/** The only routes that answer without a token (`@Public()`). */
const PUBLIC_ROUTES = [
  "GET /v1/health",
  "POST /v1/accounts",
  "POST /v1/accounts/email-verification",
  "POST /v1/accounts/email-verification/code",
  "POST /v1/auth/sessions",
  "POST /v1/auth/sessions/refresh",
];

const HTTP_METHODS = ["get", "post", "put", "patch", "delete"] as const;

// Runs against the real PostgreSQL from DATABASE_URL.
describe("account deletion: errors, limits, faults and logs (integration)", () => {
  const server = new DeletionTestApp();

  beforeAll(async () => {
    await server.start();
  });

  afterAll(async () => {
    await server.stop();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  /** Everything a refused or failed deletion must leave as it was. */
  async function stateOf(member: Member): Promise<unknown> {
    return {
      rows: await server.rowsOf(member.userId),
      files: await server.filesOf(member.userId),
    };
  }

  function expectFieldError(
    response: Response,
    field: string,
    code: string,
  ): void {
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      code: "VALIDATION_ERROR",
      errors: [{ field, code }],
    });
  }

  async function expiredTokenOf(member: Member): Promise<string> {
    const jwt = server.app.get(JwtService);
    const { sid } = jwt.decode<{ sid: string }>(member.accessToken);
    return jwt.signAsync(
      { sub: member.userId, sid, exp: Math.floor(Date.now() / 1000) - 60 },
      { algorithm: "HS256", issuer: TOKEN_ISSUER, audience: TOKEN_AUDIENCE },
    );
  }

  it("AC-4: refuses a wrong password and deletes nothing", async () => {
    const member = await server.registerWithData("Finn");
    const before = await stateOf(member);

    for (const password of [
      "Wr0ngGeheim!",
      PASSWORD.toLowerCase(),
      `${PASSWORD} `,
    ]) {
      const response = await server.requestDeletion(member.auth, { password });
      expectFieldError(response, "password", "WRONG_PASSWORD");
    }

    expect(await stateOf(member)).toEqual(before);
    await server.http().get("/v1/me").set(member.auth).expect(200);
  });

  it("AC-5: validates the body before any password is checked", async () => {
    const member = await server.register("Gina");
    const victim = await server.register("Hugo");
    const before = await stateOf(member);
    const verify = jest.spyOn(
      server.app.get(AuthService),
      "verifyUserPassword",
    );

    const invalid: [object, string][] = [
      [{}, "REQUIRED"],
      [{ password: "" }, "REQUIRED"],
      [{ password: 12345678 }, "REQUIRED"],
      [{ password: "a".repeat(129) }, "TOO_LONG"],
    ];
    for (const [body, code] of invalid) {
      const response = await server.requestDeletion(member.auth, body);
      expectFieldError(response, "password", code);
    }
    const extraField = await server.requestDeletion(member.auth, {
      password: PASSWORD,
      userId: victim.userId,
    });

    expectFieldError(extraField, "userId", "UNKNOWN_FIELD");
    expect(verify).not.toHaveBeenCalled();
    expect(await stateOf(member)).toEqual(before);
    await server.http().get("/v1/me").set(victim.auth).expect(200);
  });

  describe("AC-6: authentication", () => {
    it("answers 401 without, with an expired and with a malformed token", async () => {
      const member = await server.register("Ida");
      const before = await stateOf(member);
      const headers: Record<string, string>[] = [
        {},
        { Authorization: `Bearer ${await expiredTokenOf(member)}` },
        { Authorization: "Bearer not-a-jwt" },
      ];

      for (const header of headers) {
        const response = await server.requestDeletion(header);
        expect(response.status).toBe(401);
        expect(response.body).toMatchObject({ code: "UNAUTHENTICATED" });
      }

      expect(await stateOf(member)).toEqual(before);
    });

    it("protects every route except the public ones", async () => {
      const document = SwaggerModule.createDocument(
        server.app,
        new DocumentBuilder().build(),
      );
      const open: string[] = [];
      const routes: string[] = [];
      for (const [path, operations] of Object.entries(document.paths)) {
        for (const method of HTTP_METHODS.filter((m) => operations[m])) {
          const route = `${method.toUpperCase()} ${path}`;
          const url = path.replaceAll(/\{\w+\}/g, randomUUID());
          const response = await server.http()[method](url);
          routes.push(route);
          if (response.status !== 401) open.push(route);
        }
      }

      expect(routes).toContain("POST /v1/me/deletion");
      expect(open.sort()).toEqual(PUBLIC_ROUTES);
    });
  });

  it("AC-9: limits to 5 requests per 15 minutes and user, right password included", async () => {
    const a = await server.register("Jan");
    const b = await server.register("Kim");
    const wrong = { password: "Wr0ngGeheim!" };
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await server.requestDeletion(a.auth, wrong)).status).toBe(400);
    }

    const limited = await server.requestDeletion(a.auth);

    expect(limited.status).toBe(429);
    expect(limited.body).toMatchObject({ code: "RATE_LIMITED" });
    const retryAfter = Number(limited.get("Retry-After"));
    expect(retryAfter).toBeGreaterThanOrEqual(1);
    expect(retryAfter).toBeLessThanOrEqual(WINDOW_SECONDS);
    await server.http().get("/v1/me").set(a.auth).expect(200);
    expect((await server.requestDeletion(b.auth, wrong)).status).toBe(400);

    server.clock.advance(WINDOW_SECONDS * 1000);
    expect((await server.requestDeletion(a.auth)).status).toBe(204);
    expect(countRows(await server.rowsOf(a.userId))).toEqual(NO_ROWS);
  });

  it("AC-10: answers 204 and logs the event when the files cannot be removed", async () => {
    const member = await server.registerWithData("Lea");
    jest
      .spyOn(server.app.get(MediaService), "removeAllOfUser")
      .mockRejectedValueOnce(new Error(`EACCES: ${server.mediaRoot}/other`));

    const response = await server.requestDeletion(member.auth);

    expect(response.status).toBe(204);
    expect(countRows(await server.rowsOf(member.userId))).toEqual(NO_ROWS);
    expect(
      server.eventsOf("media_cleanup_failed", member.userId),
    ).toHaveLength(1);
    expect(
      server.logger.lines.filter((line) => line.includes(server.mediaRoot)),
    ).toEqual([]);
  });

  describe("AC-11: a database error during the transaction", () => {
    /** The matches are already deleted when this trigger fires: proves a real rollback. */
    async function withFailingUserDelete<T>(
      userId: string,
      run: () => Promise<T>,
    ): Promise<T> {
      try {
        await server.db.query(
          `CREATE FUNCTION ${FAULT}() RETURNS trigger LANGUAGE plpgsql
           AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END $$`,
        );
        await server.db.query(
          `CREATE TRIGGER ${FAULT} BEFORE DELETE ON users FOR EACH ROW
           WHEN (OLD.id = '${userId}'::uuid) EXECUTE FUNCTION ${FAULT}()`,
        );
        return await run();
      } finally {
        await server.db.query(`DROP TRIGGER IF EXISTS ${FAULT} ON users`);
        await server.db.query(`DROP FUNCTION IF EXISTS ${FAULT}()`);
      }
    }

    it("answers 500 without detail, keeps everything, and a retry works", async () => {
      const member = await server.registerWithData("Mara");
      const partner = await server.registerWithData("Nils");
      await server.matchAndChat(member, partner);
      const before = await stateOf(member);

      const failed = await withFailingUserDelete(member.userId, () =>
        server.requestDeletion(member.auth),
      );

      expect(failed.status).toBe(500);
      expect(failed.body).toMatchObject({ code: "INTERNAL_ERROR" });
      expect(failed.body).not.toHaveProperty("detail");
      expect(failed.text).not.toContain("injected failure");
      expect(await stateOf(member)).toEqual(before);
      expect(server.eventsOf("account_deleted", member.userId)).toEqual([]);
      expect((await server.requestDeletion(member.auth)).status).toBe(204);
    });
  });

  it("performance: one deletion with password check stays below 5 s", async () => {
    const member = await server.registerWithData("Omar");
    const startedAt = performance.now();

    const response = await server.requestDeletion(member.auth);

    const durationMs = Math.round(performance.now() - startedAt);
    process.stdout.write(`POST /v1/me/deletion took ${durationMs} ms\n`);
    expect(response.status).toBe(204);
    expect(durationMs).toBeLessThan(MAX_DURATION_MS);
  });

  it("AC-14: no response or log line contains personal data or credentials", () => {
    expect(server.leaks()).toEqual([]);
  });
});
