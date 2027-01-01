import { toGym } from "../domain/gym-mapper";
import type { StoredGym } from "../domain/gym-mapper";

const stored = (overrides: Partial<StoredGym> = {}): StoredGym => ({
  id: "0194f3a0-0000-7000-8000-000000000001",
  name: "Fitness First München Laim",
  city: "München",
  countryCode: "DE",
  status: "active",
  isWellpass: false,
  ...overrides,
});

describe("toGym", () => {
  it("returns city, country, status and the deprecated location label (AC-12)", () => {
    expect(toGym(stored())).toEqual({
      id: "0194f3a0-0000-7000-8000-000000000001",
      name: "Fitness First München Laim",
      city: "München",
      countryCode: "DE",
      isWellpass: false,
      status: "active",
      locationLabel: "München",
    });
  });

  it("returns city null and an empty location label for a gym without city (AC-12)", () => {
    const gym = toGym(stored({ city: null }));

    expect(gym.city).toBeNull();
    expect(gym.locationLabel).toBe("");
  });

  it("sends a hidden gym as active (AC-16)", () => {
    const gym = toGym(stored({ status: "hidden" }));

    expect(gym.status).toBe("active");
    expect(JSON.stringify(gym)).not.toContain("hidden");
  });

  it("keeps a pending gym pending", () => {
    expect(toGym(stored({ status: "pending" })).status).toBe("pending");
  });

  it("keeps a Thai gym and Thai script unchanged", () => {
    const gym = toGym(stored({ countryCode: "TH", name: "ยิม 💪", city: null }));

    expect(gym.countryCode).toBe("TH");
    expect(gym.name).toBe("ยิม 💪");
  });

  it("refuses a country the contract does not know", () => {
    expect(() => toGym(stored({ countryCode: "FR" }))).toThrow(
      /unsupported country code/,
    );
  });

  it("never exposes the creator or OSM ids", () => {
    const row = {
      ...stored(),
      createdByUserId: "0194f3a0-0000-7000-8000-000000000002",
      osmType: "node",
      osmId: 1n,
    };

    expect(Object.keys(toGym(row)).sort()).toEqual([
      "city",
      "countryCode",
      "id",
      "isWellpass",
      "locationLabel",
      "name",
      "status",
    ]);
  });
});
