import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OsmGymFileError, readOsmGymDataset } from "../osm/osm-gym-dataset";

const VALID_ROW = ["node", 1, "Geheimes Gym", "Köln", "DE"];

function datasetWith(overrides: Record<string, unknown>): string {
  return JSON.stringify({
    source: "OpenStreetMap",
    licence: "ODbL-1.0",
    attribution: "© OpenStreetMap contributors",
    extractedAt: "2027-01-01T10:00:00.000Z",
    counts: {
      DE: 1,
      TH: 0,
      total: 1,
      droppedNoName: 0,
      droppedLifecycle: 0,
      droppedTooLong: 0,
    },
    rows: [VALID_ROW],
    ...overrides,
  });
}

describe("readOsmGymDataset", () => {
  let directory: string;
  let file: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "osm-gyms-"));
    file = join(directory, "gyms.osm.json");
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it("returns a valid file", () => {
    writeFileSync(file, datasetWith({}));

    expect(readOsmGymDataset(file).rows).toEqual([VALID_ROW]);
  });

  it("fails when the file is missing", () => {
    expect(() => readOsmGymDataset(file)).toThrow(
      new OsmGymFileError("is missing or unreadable"),
    );
  });

  it("fails on invalid JSON without quoting the content", () => {
    writeFileSync(file, "Geheimes Gym");

    expect(() => readOsmGymDataset(file)).toThrow(
      new OsmGymFileError("is not valid JSON"),
    );
  });

  it.each([
    ["unknown OSM type", ["area", 1, "Gym", null, "DE"]],
    ["id 0", ["node", 0, "Gym", null, "DE"]],
    ["id as text", ["node", "1", "Gym", null, "DE"]],
    ["blank name", ["node", 1, " ", null, "DE"]],
    ["name with 121 characters", ["node", 1, "x".repeat(121), null, "DE"]],
    ["city with 121 characters", ["node", 1, "Gym", "x".repeat(121), "DE"]],
    ["unknown country", ["node", 1, "Gym", null, "AT"]],
    ["missing column", ["node", 1, "Gym", "DE"]],
  ])("rejects a row with %s, without quoting it", (_, row) => {
    writeFileSync(file, datasetWith({ rows: [VALID_ROW, row] }));

    expect(() => readOsmGymDataset(file)).toThrow(
      new OsmGymFileError("has an invalid header or row"),
    );
  });

  it.each([
    ["another licence", { licence: "MIT" }],
    ["an invalid timestamp", { extractedAt: "yesterday" }],
    ["incomplete counts", { counts: { DE: 1 } }],
    ["no rows", { rows: undefined }],
  ])("rejects a header with %s", (_, overrides) => {
    writeFileSync(file, datasetWith(overrides));

    expect(() => readOsmGymDataset(file)).toThrow(OsmGymFileError);
  });
});
