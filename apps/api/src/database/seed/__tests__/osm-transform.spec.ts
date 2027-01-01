import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readOsmGymDataset } from "../osm/osm-gym-dataset";
import type { OsmGymDataset } from "../osm/osm-gym-dataset";
import {
  buildOsmGymDataset,
  serializeOsmGymDataset,
} from "../osm/osm-transform";
import type { OsmTags, OverpassElement } from "../osm/osm-transform";

// All elements are invented.
const EXTRACTED_AT = new Date("2027-01-01T10:00:00.000Z");

function node(id: number, tags: OsmTags): OverpassElement {
  return { type: "node", id, tags };
}

/** An element without tags: the areas after it belong to this gym. */
function marker(id: number): OverpassElement {
  return { type: "node", id };
}

function area(id: number, tags: OsmTags): OverpassElement {
  return { type: "area", id, tags };
}

function transformGerman(...elements: OverpassElement[]): OsmGymDataset {
  return buildOsmGymDataset({ DE: elements, TH: [] }, EXTRACTED_AT);
}

function transformThai(...elements: OverpassElement[]): OsmGymDataset {
  return buildOsmGymDataset({ DE: [], TH: elements }, EXTRACTED_AT);
}

function cities(dataset: OsmGymDataset): (string | null)[] {
  return dataset.rows.map((row) => row[3]);
}

describe("buildOsmGymDataset: kept elements (AC-1)", () => {
  it("keeps only named elements without a lifecycle prefix", () => {
    const dataset = transformGerman(
      node(1, { name: "Offenes Gym" }),
      node(2, { leisure: "fitness_centre" }),
      node(3, { name: "   " }),
      node(4, { name: "Zu A", "disused:leisure": "fitness_centre" }),
      node(5, { name: "Zu B", "abandoned:leisure": "fitness_centre" }),
      node(6, { name: "Zu C", "was:amenity": "dojo" }),
    );

    expect(dataset.rows).toEqual([["node", 1, "Offenes Gym", null, "DE"]]);
    expect(dataset.counts).toMatchObject({
      droppedNoName: 2,
      droppedLifecycle: 3,
    });
  });
});

describe("buildOsmGymDataset: city (AC-2)", () => {
  it("prefers the address city, then town, then village", () => {
    const dataset = transformGerman(
      node(1, { name: "A", "addr:city": "Köln", "addr:town": "Nein" }),
      node(2, { name: "B", "addr:town": "Husum" }),
      node(3, { name: "C", "addr:village": "Kleindorf" }),
      node(4, { name: "D", "addr:city": " ", "addr:town": " Celle " }),
    );

    expect(cities(dataset)).toEqual(["Köln", "Husum", "Kleindorf", "Celle"]);
  });

  it("falls back to the enclosing German municipality", () => {
    const dataset = transformGerman(
      node(1, { name: "A" }),
      marker(1),
      area(10, { name: "Bundesland", admin_level: "4" }),
      area(11, { name: "Landkreis", admin_level: "6" }),
      area(12, { name: "Gemeinde", admin_level: "8" }),
    );

    expect(cities(dataset)).toEqual(["Gemeinde"]);
  });

  it("uses the city itself when it has no level 8 area", () => {
    const dataset = transformGerman(
      node(1, { name: "A" }),
      marker(1),
      area(10, {
        name: "Bayern",
        admin_level: "4",
        "de:amtlicher_gemeindeschluessel": "09",
      }),
      area(11, {
        name: "München",
        admin_level: "6",
        "de:amtlicher_gemeindeschluessel": "09162000",
      }),
    );

    expect(cities(dataset)).toEqual(["München"]);
  });

  it("falls back to the enclosing Thai province", () => {
    const dataset = transformThai(
      node(1, { name: "A" }),
      marker(1),
      area(10, { name: "อำเภอ", admin_level: "6" }),
      area(11, { name: "จังหวัดภูเก็ต", admin_level: "4" }),
    );

    expect(cities(dataset)).toEqual(["จังหวัดภูเก็ต"]);
  });

  // Some Overpass servers answer areas derived from closed ways with the type "way".
  it("treats an administrative boundary returned as a way as an area, not as a gym", () => {
    const dataset = transformThai(node(1, { name: "A" }), marker(1), {
      type: "way",
      id: 10,
      tags: {
        name: "เกาะยาวใหญ่",
        boundary: "administrative",
        admin_level: "4",
      },
    });

    expect(dataset.rows).toEqual([["node", 1, "A", "เกาะยาวใหญ่", "TH"]]);
  });

  it("is null without address and enclosing area, or when it is too long", () => {
    const dataset = transformGerman(
      node(1, { name: "A" }),
      node(2, { name: "B", "addr:city": "x".repeat(121) }),
      marker(1),
    );

    expect(cities(dataset)).toEqual([null, null]);
  });

  it("assigns areas to the marker before them and picks the lowest id on a border", () => {
    const dataset = transformGerman(
      node(1, { name: "A" }),
      node(2, { name: "B" }),
      marker(1),
      area(21, { name: "Zweite", admin_level: "8" }),
      area(20, { name: "Erste", admin_level: "8" }),
      marker(2),
      area(30, { name: "Andere", admin_level: "8" }),
    );

    expect(cities(dataset)).toEqual(["Erste", "Andere"]);
  });
});

describe("buildOsmGymDataset: name (AC-3)", () => {
  it("trims the name and changes nothing else", () => {
    const dataset = transformThai(
      node(1, { name: "P.Chai Muay Thai ค่ายมวยไทย", "name:en": "Other" }),
      node(2, { name: "Gym  X " }),
    );

    expect(dataset.rows.map((row) => row[2])).toEqual([
      "P.Chai Muay Thai ค่ายมวยไทย",
      "Gym  X",
    ]);
  });

  it("drops and counts a name with 121 characters, but keeps 120", () => {
    const dataset = transformGerman(
      node(1, { name: "x".repeat(121) }),
      node(2, { name: "💪".repeat(120) }),
    );

    expect(dataset.rows.map((row) => row[1])).toEqual([2]);
    expect(dataset.counts.droppedTooLong).toBe(1);
  });
});

describe("buildOsmGymDataset: rows and header (AC-5)", () => {
  const dataset = buildOsmGymDataset(
    {
      DE: [
        { type: "way", id: 5, tags: { name: "Weg" } },
        node(20, { name: "Zwanzig" }),
        node(3, { name: "Drei" }),
        node(3, { name: "Drei" }),
        node(4, {}),
        node(4, {}),
      ],
      TH: [node(1, { name: "Thai" })],
    },
    EXTRACTED_AT,
  );

  it("has one row per element, sorted by country, type and id", () => {
    expect(dataset.rows).toEqual([
      ["node", 3, "Drei", null, "DE"],
      ["node", 20, "Zwanzig", null, "DE"],
      ["way", 5, "Weg", null, "DE"],
      ["node", 1, "Thai", null, "TH"],
    ]);
  });

  it("describes source, licence, time and counts of unique elements", () => {
    const { rows, ...header } = dataset;

    expect(rows).toHaveLength(header.counts.total);
    expect(header).toEqual({
      source: "OpenStreetMap",
      licence: "ODbL-1.0",
      attribution: "© OpenStreetMap contributors",
      extractedAt: "2027-01-01T10:00:00.000Z",
      counts: {
        DE: 3,
        TH: 1,
        total: 4,
        droppedNoName: 1,
        droppedLifecycle: 0,
        droppedTooLong: 0,
      },
    });
  });
});

describe("serializeOsmGymDataset", () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "osm-transform-"));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true });
  });

  it("writes one row per line and is read back unchanged", () => {
    const file = join(directory, "gyms.osm.json");
    const dataset = transformGerman(
      node(1, { name: 'Gym "Eins"', "addr:city": "Köln" }),
      node(2, { name: "Gym Zwei" }),
    );

    const text = serializeOsmGymDataset(dataset);
    writeFileSync(file, text);

    expect(text.split("\n")).toContain('    ["node",2,"Gym Zwei",null,"DE"]');
    expect(readOsmGymDataset(file)).toEqual(dataset);
  });
});
