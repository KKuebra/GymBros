import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SUPPORTED_COUNTRIES } from "@gymbro/shared";
import type { CountryCode } from "@gymbro/shared";

export const OSM_TYPES = ["node", "way", "relation"] as const;
export type OsmType = (typeof OSM_TYPES)[number];

/** Identity of one OpenStreetMap object. */
export interface OsmReference {
  readonly type: OsmType;
  readonly id: number;
}

/** One gym as stored in `gyms.osm.json`; a tuple keeps the file small. */
export type OsmGymRow = readonly [
  osmType: OsmType,
  osmId: number,
  name: string,
  city: string | null,
  countryCode: CountryCode,
];

export interface OsmGymCounts {
  readonly DE: number;
  readonly TH: number;
  readonly total: number;
  readonly droppedNoName: number;
  readonly droppedLifecycle: number;
  readonly droppedTooLong: number;
}

/** Licence fields required by the ODbL; every dataset carries them. */
export const OSM_LICENCE_HEADER = {
  source: "OpenStreetMap",
  licence: "ODbL-1.0",
  attribution: "© OpenStreetMap contributors",
} as const;

export type OsmGymDataset = typeof OSM_LICENCE_HEADER & {
  /** ISO 8601. */
  readonly extractedAt: string;
  readonly counts: OsmGymCounts;
  readonly rows: readonly OsmGymRow[];
};

/** Limit of the `gyms` table for name and city (CHECK constraints). */
const MAX_TEXT_LENGTH = 120;
const ROW_LENGTH = 5;

/** The committed file next to this module (`npm run build` copies it into `dist`). */
export const OSM_GYMS_FILE = join(__dirname, "gyms.osm.json");

/** The data file cannot be used. The message never quotes file content. */
export class OsmGymFileError extends Error {
  constructor(reason: string) {
    super(`The OSM gym file ${reason}.`);
    this.name = "OsmGymFileError";
  }
}

/** Counts characters like PostgreSQL `char_length`, not UTF-16 units. */
export function exceedsTextLimit(text: string): boolean {
  return [...text].length > MAX_TEXT_LENGTH;
}

/** Reads and validates the whole file, so a broken file stops the seed before any write. */
export function readOsmGymDataset(path: string): OsmGymDataset {
  const content = parseJson(readText(path));
  if (!isDataset(content)) {
    throw new OsmGymFileError("has an invalid header or row");
  }
  return content;
}

function readText(path: string): string {
  try {
    return readFileSync(path, "utf8");
  } catch {
    throw new OsmGymFileError("is missing or unreadable");
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // The original error quotes file content, so it is not passed on.
    throw new OsmGymFileError("is not valid JSON");
  }
}

function isDataset(value: unknown): value is OsmGymDataset {
  return (
    isRecord(value) &&
    hasLicenceHeader(value) &&
    isTimestamp(value.extractedAt) &&
    isCounts(value.counts) &&
    Array.isArray(value.rows) &&
    value.rows.every(isRow)
  );
}

function hasLicenceHeader(value: Record<string, unknown>): boolean {
  return Object.entries(OSM_LICENCE_HEADER).every(
    ([key, expected]) => value[key] === expected,
  );
}

function isTimestamp(value: unknown): boolean {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

function isCounts(value: unknown): value is OsmGymCounts {
  const keys: readonly (keyof OsmGymCounts)[] = [
    "DE",
    "TH",
    "total",
    "droppedNoName",
    "droppedLifecycle",
    "droppedTooLong",
  ];
  return isRecord(value) && keys.every((key) => Number.isInteger(value[key]));
}

function isRow(value: unknown): value is OsmGymRow {
  if (!Array.isArray(value) || value.length !== ROW_LENGTH) return false;
  const [osmType, osmId, name, city, countryCode] = value as unknown[];
  return (
    isOneOf(OSM_TYPES, osmType) &&
    isOsmId(osmId) &&
    isText(name) &&
    (city === null || isText(city)) &&
    isOneOf(SUPPORTED_COUNTRIES, countryCode)
  );
}

function isOneOf(allowed: readonly unknown[], value: unknown): boolean {
  return allowed.includes(value);
}

function isOsmId(value: unknown): boolean {
  return Number.isSafeInteger(value) && Number(value) > 0;
}

function isText(value: unknown): boolean {
  return (
    typeof value === "string" && value.trim() !== "" && !exceedsTextLimit(value)
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
