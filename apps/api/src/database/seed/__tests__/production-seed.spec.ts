import { assertNoPlaceholder, PlaceholderGymError } from "../gym-seeder";
import { PLACEHOLDER_GYM_NAME, PRODUCTION_GYMS } from "../gyms.production";
import {
  ProductionRefusedError,
  refuseInProduction,
} from "../production-guard";

describe("refuseInProduction", () => {
  const originalEnvironment = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnvironment;
  });

  it.each(["db:seed", "demo:like-back", "demo:refresh-posts"])(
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

describe("production gyms", () => {
  it("has no duplicate gym", () => {
    const keys = PRODUCTION_GYMS.map(
      (gym) => `${gym.name}|${gym.locationLabel}`,
    );

    expect(new Set(keys).size).toBe(keys.length);
  });

  it("passes the production guard with the real list", () => {
    expect(PRODUCTION_GYMS.length).toBeGreaterThan(0);
    expect(() => assertNoPlaceholder(PRODUCTION_GYMS)).not.toThrow();
  });

  it("is refused in production while the placeholder is still in the list", () => {
    const gyms = [
      { name: PLACEHOLDER_GYM_NAME, locationLabel: "x", isWellpass: false },
    ];

    expect(() => assertNoPlaceholder(gyms)).toThrow(PlaceholderGymError);
  });

  it("accepts real gyms", () => {
    const gyms = [
      { name: "Fitness Example", locationLabel: "Berlin", isWellpass: true },
    ];

    expect(() => assertNoPlaceholder(gyms)).not.toThrow();
  });
});
