import { Injectable, Logger } from "@nestjs/common";
import type { CountryCode } from "@gymbro/shared";
import { PrismaService } from "../prisma.service";
import { PLACEHOLDER_GYM_NAME } from "./gyms.production";
import type { ProductionGym } from "./gyms.production";

const GERMANY: CountryCode = "DE";
const CURATED = "curated";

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
      await this.upsert(gym);
    }
    this.logger.log(`Seeded ${gyms.length} gyms.`);
  }

  /** Name and city are no longer unique (OSM), so curated rows are matched explicitly. */
  private async upsert(gym: ProductionGym): Promise<void> {
    const existing = await this.prisma.gym.findFirst({
      where: { name: gym.name, city: gym.city, source: CURATED },
      select: { id: true },
    });
    if (existing) {
      await this.prisma.gym.update({
        where: { id: existing.id },
        data: { isWellpass: gym.isWellpass },
      });
      return;
    }
    await this.prisma.gym.create({
      data: { ...gym, countryCode: GERMANY, source: CURATED },
    });
  }
}

/** Production must not offer the template entry to testers. */
export function assertNoPlaceholder(gyms: readonly ProductionGym[]): void {
  if (gyms.some((gym) => gym.name === PLACEHOLDER_GYM_NAME)) {
    throw new PlaceholderGymError();
  }
}
