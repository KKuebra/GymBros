import { randomUUID } from "node:crypto";
import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma.service";
import { PLACEHOLDER_GYM_NAME } from "./gyms.production";
import type { ProductionGym } from "./gyms.production";

/** Thrown when the data file still contains the template entry. */
export class PlaceholderGymError extends Error {
  constructor() {
    super(
      "gyms.production.ts still contains the placeholder gym; enter the real gyms first.",
    );
    this.name = "PlaceholderGymError";
  }
}

/** Upserts the real gyms; safe to run on every deploy. */
@Injectable()
export class GymSeeder {
  private readonly logger = new Logger(GymSeeder.name);

  constructor(private readonly prisma: PrismaService) {}

  async seed(gyms: readonly ProductionGym[]): Promise<void> {
    for (const gym of gyms) {
      await this.prisma.gym.upsert({
        where: {
          name_locationLabel: {
            name: gym.name,
            locationLabel: gym.locationLabel,
          },
        },
        create: { id: randomUUID(), ...gym },
        update: { isWellpass: gym.isWellpass },
      });
    }
    this.logger.log(`Seeded ${gyms.length} gyms.`);
  }
}

/** Production must not offer the template entry to testers. */
export function assertNoPlaceholder(gyms: readonly ProductionGym[]): void {
  if (gyms.some((gym) => gym.name === PLACEHOLDER_GYM_NAME)) {
    throw new PlaceholderGymError();
  }
}
