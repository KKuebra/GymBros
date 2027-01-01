import { SUPPORTED_COUNTRIES } from "@gymbro/shared";
import type { CountryCode } from "@gymbro/shared";
import {
  exceedsTextLimit,
  OSM_LICENCE_HEADER,
  OSM_TYPES,
} from "./osm-gym-dataset";
import type { OsmGymDataset, OsmGymRow, OsmType } from "./osm-gym-dataset";

export type OsmTags = Readonly<Record<string, string>>;

/** One element of an Overpass answer; `area` elements only serve the city lookup. */
export interface OverpassElement {
  readonly type: string;
  readonly id: number;
  readonly tags?: OsmTags;
}

export type OverpassAnswers = Readonly<
  Record<CountryCode, readonly OverpassElement[]>
>;

interface GymElement {
  readonly type: OsmType;
  readonly id: number;
  readonly tags: OsmTags;
  readonly countryCode: CountryCode;
  readonly areas: readonly OverpassElement[];
}

type DropReason = "droppedNoName" | "droppedLifecycle" | "droppedTooLong";

const LIFECYCLE_PREFIXES = ["disused:", "abandoned:", "was:"];
const ADDRESS_CITY_KEYS = ["addr:city", "addr:town", "addr:village"];
const MUNICIPALITY_KEY = "de:amtlicher_gemeindeschluessel";
const MUNICIPALITY_KEY_PATTERN = /^\d{8}$/;

/** Turns the Overpass answers of all countries into the content of `gyms.osm.json`. */
export function buildOsmGymDataset(
  answers: OverpassAnswers,
  extractedAt: Date,
): OsmGymDataset {
  const gyms = uniqueGyms(
    SUPPORTED_COUNTRIES.flatMap((country) =>
      collectGyms(answers[country], country),
    ),
  );
  const reasons = gyms.map((gym) => dropReason(gym.tags));
  const rows = gyms
    .filter((_, index) => reasons[index] === null)
    .map(toRow)
    .sort(compareRows);
  const dropped = (reason: DropReason): number =>
    reasons.filter((candidate) => candidate === reason).length;
  return {
    ...OSM_LICENCE_HEADER,
    extractedAt: extractedAt.toISOString(),
    counts: {
      DE: countCountry(rows, "DE"),
      TH: countCountry(rows, "TH"),
      total: rows.length,
      droppedNoName: dropped("droppedNoName"),
      droppedLifecycle: dropped("droppedLifecycle"),
      droppedTooLong: dropped("droppedTooLong"),
    },
    rows,
  };
}

/** One row per line, so a later extract gives a readable diff. */
export function serializeOsmGymDataset(dataset: OsmGymDataset): string {
  const { rows, ...header } = dataset;
  const headerLines = Object.entries(header).map(
    ([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)},`,
  );
  const rowLines = rows.map((row) => `    ${JSON.stringify(row)}`).join(",\n");
  return ["{", ...headerLines, '  "rows": [', rowLines, "  ]", "}", ""].join(
    "\n",
  );
}

function collectGyms(
  elements: readonly OverpassElement[],
  countryCode: CountryCode,
): GymElement[] {
  const areasByGym = groupAreasByGym(elements);
  return elements.flatMap(({ type, id, tags }) =>
    isOsmType(type) && tags && !isAdministrativeArea({ type, id, tags })
      ? [
          {
            type,
            id,
            tags,
            countryCode,
            areas: areasByGym.get(elementKey({ type, id })) ?? [],
          },
        ]
      : [],
  );
}

/** Areas follow the marker (element without tags) of the gym they enclose. */
function groupAreasByGym(
  elements: readonly OverpassElement[],
): Map<string, OverpassElement[]> {
  const areasByGym = new Map<string, OverpassElement[]>();
  let current: OverpassElement[] = [];
  for (const element of elements) {
    if (isAdministrativeArea(element)) {
      current.push(element);
    } else if (!element.tags) {
      current = [];
      areasByGym.set(elementKey(element), current);
    }
  }
  return areasByGym;
}

/**
 * Some Overpass servers answer areas derived from closed ways with the type "way", so the boundary
 * tag identifies them as well.
 */
function isAdministrativeArea({ type, tags }: OverpassElement): boolean {
  return type === "area" || tags?.boundary === "administrative";
}

function uniqueGyms(gyms: readonly GymElement[]): GymElement[] {
  const byKey = new Map<string, GymElement>();
  for (const gym of gyms) {
    const key = elementKey(gym);
    if (!byKey.has(key)) byKey.set(key, gym);
  }
  return [...byKey.values()];
}

function elementKey(element: Pick<OverpassElement, "type" | "id">): string {
  return `${element.type}/${element.id}`;
}

function dropReason(tags: OsmTags): DropReason | null {
  const name = gymName(tags);
  if (name === "") return "droppedNoName";
  if (Object.keys(tags).some(isLifecycleKey)) return "droppedLifecycle";
  return exceedsTextLimit(name) ? "droppedTooLong" : null;
}

function isLifecycleKey(key: string): boolean {
  return LIFECYCLE_PREFIXES.some((prefix) => key.startsWith(prefix));
}

function gymName(tags: OsmTags): string {
  return tags.name?.trim() ?? "";
}

function toRow(gym: GymElement): OsmGymRow {
  return [gym.type, gym.id, gymName(gym.tags), cityOf(gym), gym.countryCode];
}

function cityOf(gym: GymElement): string | null {
  const candidates = [
    ...ADDRESS_CITY_KEYS.map((key) => gym.tags[key]),
    enclosingArea(gym)?.tags?.name,
  ];
  const city = candidates
    .map((candidate) => candidate?.trim())
    .find((candidate) => candidate);
  return city && !exceedsTextLimit(city) ? city : null;
}

function enclosingArea(gym: GymElement): OverpassElement | undefined {
  // On a border several areas match; the lowest id keeps the output stable.
  const areas = [...gym.areas].sort((a, b) => a.id - b.id);
  if (gym.countryCode === "TH") return areas.find(hasAdminLevel("4"));
  return areas.find(hasAdminLevel("8")) ?? areas.find(isCityWithoutDistrict);
}

function hasAdminLevel(level: string): (area: OverpassElement) => boolean {
  return (area) => area.tags?.admin_level === level;
}

/** München, Berlin and similar cities have no level 8 area, but an 8-digit municipality key. */
function isCityWithoutDistrict(area: OverpassElement): boolean {
  return MUNICIPALITY_KEY_PATTERN.test(area.tags?.[MUNICIPALITY_KEY] ?? "");
}

function isOsmType(type: string): type is OsmType {
  return OSM_TYPES.some((osmType) => osmType === type);
}

function countCountry(
  rows: readonly OsmGymRow[],
  country: CountryCode,
): number {
  return rows.filter((row) => row[4] === country).length;
}

function compareRows(a: OsmGymRow, b: OsmGymRow): number {
  return compareText(a[4], b[4]) || compareText(a[0], b[0]) || a[1] - b[1];
}

function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
