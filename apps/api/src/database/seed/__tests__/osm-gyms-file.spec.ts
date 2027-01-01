import { CURATED_GYMS } from "../gyms.curated";
import { OSM_GYMS_FILE, readOsmGymDataset } from "../osm/osm-gym-dataset";
import type { OsmGymDataset } from "../osm/osm-gym-dataset";

// Checks the committed extract; fails until `npm run osm:extract` has created it. The reader
// validates every row (type, id, name length, country).
describe("committed gyms.osm.json (AC-7)", () => {
  let dataset: OsmGymDataset;

  beforeAll(() => {
    dataset = readOsmGymDataset(OSM_GYMS_FILE);
  });

  function countOf(country: string): number {
    return dataset.rows.filter((row) => row[4] === country).length;
  }

  it("names source, licence and attribution", () => {
    expect(dataset).toMatchObject({
      source: "OpenStreetMap",
      licence: "ODbL-1.0",
      attribution: "© OpenStreetMap contributors",
    });
  });

  it("has a plausible number of gyms per country", () => {
    expect(countOf("DE")).toBeGreaterThanOrEqual(7_000);
    expect(countOf("TH")).toBeGreaterThanOrEqual(400);
    expect(dataset.rows.length).toBeLessThanOrEqual(15_000);
  });

  it("has header counts equal to the rows", () => {
    expect(dataset.counts).toMatchObject({
      DE: countOf("DE"),
      TH: countOf("TH"),
      total: dataset.rows.length,
    });
  });

  it("contains every OSM element once", () => {
    const keys = dataset.rows.map(([type, id]) => `${type}/${id}`);

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("contains the OSM element of every matched curated club", () => {
    const keys = new Set(dataset.rows.map(([type, id]) => `${type}/${id}`));
    const missing = CURATED_GYMS.filter(
      ({ osm }) => osm && !keys.has(`${osm.type}/${osm.id}`),
    );

    expect(missing).toEqual([]);
  });
});
