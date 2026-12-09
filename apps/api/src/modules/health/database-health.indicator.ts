import { Injectable, Logger } from "@nestjs/common";
import { HealthIndicatorService } from "@nestjs/terminus";
import { PrismaService } from "../../database/prisma.service";

const PING_TIMEOUT = "3s";

/** Thrown when the database does not answer; carries no connection details. */
export class DatabaseUnreachableError extends Error {
  constructor() {
    super("Database is unreachable.");
    this.name = "DatabaseUnreachableError";
  }
}

/** Reports whether PostgreSQL answers a trivial query. */
@Injectable()
export class DatabaseHealthIndicator {
  private readonly logger = new Logger(DatabaseHealthIndicator.name);

  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly prisma: PrismaService,
  ) {}

  isHealthy(key: string) {
    return this.healthIndicatorService
      .check(key)
      .attempt(() => this.ping())
      .withTimeout(PING_TIMEOUT);
  }

  // The health response is public: driver errors (hosts, ports) go to the
  // log only, the response gets a generic message.
  private async ping(): Promise<void> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.error(
        "Database ping failed",
        error instanceof Error ? error.stack : undefined,
      );
      throw new DatabaseUnreachableError();
    }
  }
}
