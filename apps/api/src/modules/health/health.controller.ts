import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { HealthCheck, HealthCheckService } from "@nestjs/terminus";
import type { HealthCheckResult } from "@nestjs/terminus";
import { Public } from "../../common/auth/public.decorator";
import { DatabaseHealthIndicator } from "./database-health.indicator";

/**
 * GET /v1/health — readiness of the API for the container health check.
 * 200 when every dependency is up, 503 otherwise. Contains no secrets.
 */
@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: DatabaseHealthIndicator,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    return this.health.check([() => this.database.isHealthy("database")]);
  }
}
