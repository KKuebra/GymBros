import { Injectable } from "@nestjs/common";
import type { OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaPg } from "@prisma/adapter-pg";
import type { EnvironmentVariables } from "../config/environment";
import { PrismaClient } from "./generated/prisma/client";

/**
 * Prisma client for the whole API (Prisma 7 with the pg driver adapter).
 * Only repositories and src/database/ use it (ESLint boundary rules).
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const connectionString = config.get("DATABASE_URL", { infer: true });
    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
