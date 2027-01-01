import { Injectable, Logger } from "@nestjs/common";
import type { CountryCode } from "@gymbro/shared";
import { PrismaService } from "../prisma.service";
import type { CuratedGym } from "./gyms.curated";
import type { OsmGymRow, OsmReference } from "./osm/osm-gym-dataset";

const GERMANY: CountryCode = "DE";
const CURATED = "curated";
const OSM = "osm";
const ACTIVE = "active";
const OSM_BATCH_SIZE = 500;

interface StoredOsmReference {
  readonly osmType: string | null;
  readonly osmId: bigint | null;
}

/**
 * Loads the gym catalog; safe to run on every deploy. Corrections by the operator (Wellpass
 * flag, status) are never overwritten and no row is ever deleted.
 */
@Injectable()
export class GymSeeder {
  private readonly logger = new Logger(GymSeeder.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Curated gyms first: they claim their OSM ids before the OSM rows are inserted. */
  async seed(
    curatedGyms: readonly CuratedGym[],
    osmRows: readonly OsmGymRow[],
  ): Promise<void> {
    let upserted = 0;
    for (const gym of curatedGyms) {
      if (await this.upsertCurated(gym)) upserted += 1;
    }
    const inserted = await this.insertOsmRows(osmRows);
    this.logger.log(
      `Gym seed: ${upserted} curated upserted, ${inserted} OSM inserted, ` +
        `${osmRows.length - inserted} OSM already present.`,
    );
  }

  /**
   * Name and city are not unique (OSM), so curated rows are matched explicitly.
   * Returns whether a row was written.
   */
  private async upsertCurated(gym: CuratedGym): Promise<boolean> {
    const existing = await this.prisma.gym.findFirst({
      where: { name: gym.name, city: gym.city, source: CURATED },
      select: { id: true, osmType: true, osmId: true },
    });
    if (!existing) {
      await this.createCurated(gym);
      return true;
    }
    if (!gym.osm || isSameReference(existing, gym.osm)) return false;
    await this.prisma.gym.update({
      where: { id: existing.id },
      data: { osmType: gym.osm.type, osmId: gym.osm.id },
    });
    return true;
  }

  private async createCurated(gym: CuratedGym): Promise<void> {
    await this.prisma.gym.create({
      data: {
        name: gym.name,
        city: gym.city,
        countryCode: GERMANY,
        source: CURATED,
        status: ACTIVE,
        isWellpass: false,
        osmType: gym.osm?.type ?? null,
        osmId: gym.osm?.id ?? null,
      },
    });
  }

  /** Existing OSM ids are skipped (`ON CONFLICT DO NOTHING`). Returns the number of new rows. */
  private async insertOsmRows(rows: readonly OsmGymRow[]): Promise<number> {
    let inserted = 0;
    for (let start = 0; start < rows.length; start += OSM_BATCH_SIZE) {
      const batch = rows.slice(start, start + OSM_BATCH_SIZE);
      const result = await this.prisma.gym.createMany({
        data: batch.map(toOsmGym),
        skipDuplicates: true,
      });
      inserted += result.count;
    }
    return inserted;
  }
}

function isSameReference(
  stored: StoredOsmReference,
  osm: OsmReference,
): boolean {
  return stored.osmType === osm.type && stored.osmId === BigInt(osm.id);
}

function toOsmGym([osmType, osmId, name, city, countryCode]: OsmGymRow) {
  return {
    osmType,
    osmId,
    name,
    city,
    countryCode,
    source: OSM,
    status: ACTIVE,
    isWellpass: false,
  };
}
