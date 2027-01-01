import "reflect-metadata";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { inspect } from "node:util";
import { Logger } from "@nestjs/common";
import type { CountryCode } from "@gymbro/shared";
import { refuseInProduction } from "../production-guard";
import { isRecord } from "./osm-gym-dataset";
import type { OsmGymDataset } from "./osm-gym-dataset";
import { buildOsmGymDataset, serializeOsmGymDataset } from "./osm-transform";
import type { OverpassElement } from "./osm-transform";
import { buildOverpassQuery } from "./overpass-query";

const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const USER_AGENT = "GymBro-osm-extract/1.0";
// The script runs from dist/database/seed/osm but writes the committed source file.
const OUTPUT_FILE = join(
  __dirname,
  "../../../../src/database/seed/osm/gyms.osm.json",
);
const CURATED_BRAND = /fitness\s*first/i;
const CURATED_CITY = "München";

const logger = new Logger("osm:extract");

export interface ExtractDependencies {
  readonly fetch: (url: string, init: RequestInit) => Promise<Response>;
  readonly write: (content: string) => void;
}

/** Overpass gave no usable answer; nothing is written. */
export class OverpassError extends Error {
  constructor(country: CountryCode, reason: string) {
    super(`Overpass request for ${country} failed: ${reason}`);
    this.name = "OverpassError";
  }
}

/** Runs the extract and returns the exit code of the process. */
export async function extractOsmGyms(
  dependencies: ExtractDependencies,
): Promise<0 | 1> {
  try {
    await runExtract(dependencies);
    return 0;
  } catch (error) {
    logger.error(inspect(error));
    return 1;
  }
}

async function runExtract(dependencies: ExtractDependencies): Promise<void> {
  refuseInProduction("osm:extract");
  // One after the other: the public server limits parallel requests.
  const answers = {
    DE: await fetchElements(dependencies.fetch, "DE"),
    TH: await fetchElements(dependencies.fetch, "TH"),
  };
  const dataset = buildOsmGymDataset(answers, new Date());
  dependencies.write(serializeOsmGymDataset(dataset));
  logger.log(`Wrote gyms.osm.json: ${JSON.stringify(dataset.counts)}`);
  logCuratedCandidates(dataset, answers.DE);
}

async function fetchElements(
  fetchAnswer: ExtractDependencies["fetch"],
  country: CountryCode,
): Promise<OverpassElement[]> {
  const response = await fetchAnswer(OVERPASS_URL, {
    method: "POST",
    headers: { "User-Agent": USER_AGENT },
    body: new URLSearchParams({ data: buildOverpassQuery(country) }),
  });
  if (!response.ok) {
    throw new OverpassError(country, `HTTP status ${response.status}`);
  }
  return readElements(await response.json(), country);
}

function readElements(body: unknown, country: CountryCode): OverpassElement[] {
  if (!isRecord(body) || !Array.isArray(body.elements)) {
    throw new OverpassError(country, "unexpected answer");
  }
  // Overpass reports timeouts and exceeded memory with status 200 and a remark.
  if (body.remark !== undefined) {
    throw new OverpassError(country, `remark ${JSON.stringify(body.remark)}`);
  }
  const elements: unknown[] = body.elements;
  if (elements.length === 0) {
    throw new OverpassError(country, "empty result");
  }
  if (!elements.every(isElement)) {
    throw new OverpassError(country, "unexpected element");
  }
  return elements;
}

function isElement(value: unknown): value is OverpassElement {
  return (
    isRecord(value) &&
    typeof value.type === "string" &&
    Number.isSafeInteger(value.id) &&
    (value.tags === undefined || isTags(value.tags))
  );
}

function isTags(value: unknown): boolean {
  return (
    isRecord(value) &&
    Object.values(value).every((tag) => typeof tag === "string")
  );
}

/** Prints what is needed to match the curated clubs by hand (`gyms.curated.ts`). */
function logCuratedCandidates(
  dataset: OsmGymDataset,
  elements: readonly OverpassElement[],
): void {
  const candidates = dataset.rows.filter(
    ([, , name, city]) => CURATED_BRAND.test(name) && city === CURATED_CITY,
  );
  for (const [type, id] of candidates) {
    const element = elements.find(
      (candidate) =>
        candidate.type === type && candidate.id === id && candidate.tags,
    );
    // The whole element: name, street and coordinates.
    logger.log(`Curated candidate: ${JSON.stringify(element)}`);
  }
}

async function main(): Promise<void> {
  process.exitCode = await extractOsmGyms({
    fetch,
    write: (content) => writeFileSync(OUTPUT_FILE, content),
  });
}

if (require.main === module) {
  void main();
}
