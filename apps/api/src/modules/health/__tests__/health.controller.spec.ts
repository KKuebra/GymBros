import { Logger, ServiceUnavailableException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { TerminusModule } from "@nestjs/terminus";
import { PrismaService } from "../../../database/prisma.service";
import { DatabaseHealthIndicator } from "../database-health.indicator";
import { HealthController } from "../health.controller";

const DRIVER_ERROR = "connect ECONNREFUSED 10.0.0.3:5432";

async function createController(
  queryRaw: jest.Mock,
): Promise<HealthController> {
  const moduleRef = await Test.createTestingModule({
    imports: [TerminusModule],
    controllers: [HealthController],
    providers: [
      DatabaseHealthIndicator,
      { provide: PrismaService, useValue: { $queryRaw: queryRaw } },
    ],
  }).compile();
  moduleRef.useLogger(false);
  return moduleRef.get(HealthController);
}

describe("HealthController", () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("reports ok when the database answers", async () => {
    const controller = await createController(
      jest.fn().mockResolvedValue([{ "?column?": 1 }]),
    );

    await expect(controller.check()).resolves.toMatchObject({
      status: "ok",
      info: { database: { status: "up" } },
    });
  });

  it("answers 503 when the database is unreachable", async () => {
    const controller = await createController(
      jest.fn().mockRejectedValue(new Error(DRIVER_ERROR)),
    );

    await expect(controller.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it("does not expose driver details in the health response", async () => {
    const controller = await createController(
      jest.fn().mockRejectedValue(new Error(DRIVER_ERROR)),
    );

    const failure = await controller.check().catch((error: unknown) => error);

    expect(JSON.stringify(failure)).not.toContain("ECONNREFUSED");
  });
});
