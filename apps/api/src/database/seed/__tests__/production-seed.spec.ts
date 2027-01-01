import { CURATED_GYMS } from "../gyms.curated";
import { OSM_TYPES } from "../osm/osm-gym-dataset";
import {
  ProductionRefusedError,
  refuseInProduction,
} from "../production-guard";

describe("refuseInProduction", () => {
  const originalEnvironment = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnvironment;
  });

  it.each(["db:seed", "demo:like-back", "demo:refresh-posts", "osm:extract"])(
    "refuses %s with NODE_ENV=production",
    (script) => {
      process.env.NODE_ENV = "production";

      expect(() => refuseInProduction(script)).toThrow(ProductionRefusedError);
    },
  );

  it("lets the script run in development", () => {
    process.env.NODE_ENV = "development";

    expect(() => refuseInProduction("db:seed")).not.toThrow();
  });
});

describe("curated gyms", () => {
  it("are the 9 Fitness First clubs in München (FR-12)", () => {
    expect(CURATED_GYMS.map((gym) => `${gym.name} | ${gym.city}`)).toEqual([
      "Fitness First München Am Marienplatz | München",
      "Fitness First München Der Bogen | München",
      "Fitness First München Glockenbach Female | München",
      "Fitness First München Haidhausen | München",
      "Fitness First München Hofstatt | München",
      "Fitness First München Laim | München",
      "Fitness First München Moosach | München",
      "Fitness First München Schwabing | München",
      "Fitness First München Sendling | München",
    ]);
  });

  it("have an OSM reference or null (AC-17)", () => {
    const references = CURATED_GYMS.map((gym) => gym.osm);
    const invalid = references.filter(
      (osm) =>
        osm !== null &&
        !(
          OSM_TYPES.includes(osm.type) &&
          Number.isSafeInteger(osm.id) &&
          osm.id > 0
        ),
    );

    expect(invalid).toEqual([]);
  });

  it("do not share an OSM element", () => {
    const keys = CURATED_GYMS.flatMap(({ osm }) =>
      osm ? [`${osm.type}/${osm.id}`] : [],
    );

    expect(new Set(keys).size).toBe(keys.length);
  });
});
