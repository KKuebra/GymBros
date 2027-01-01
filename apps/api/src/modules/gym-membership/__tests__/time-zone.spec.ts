import type { GymListService } from "../../gym-list/gym-list.service";
import { timeZoneOf } from "../domain/time-zone";
import type { GymMembershipRepository } from "../gym-membership.repository";
import { GymMembershipService } from "../gym-membership.service";

describe("timeZoneOf (FR-1)", () => {
  it("maps each gym country to its zone", () => {
    expect(timeZoneOf("DE")).toBe("Europe/Berlin");
    expect(timeZoneOf("TH")).toBe("Asia/Bangkok");
  });

  it("uses Berlin without a gym (Wellpass or no membership, AC-6)", () => {
    expect(timeZoneOf(null)).toBe("Europe/Berlin");
  });
});

describe("GymMembershipService.getTimeZone (FR-1)", () => {
  function serviceWithCountry(country: string | null): GymMembershipService {
    const repository = {
      findCountryCode: jest.fn().mockResolvedValue(country),
    };
    return new GymMembershipService(
      repository as unknown as GymMembershipRepository,
      {} as GymListService,
    );
  }

  it("uses the country of the user's gym", async () => {
    await expect(serviceWithCountry("TH").getTimeZone("user")).resolves.toBe(
      "Asia/Bangkok",
    );
  });

  it("uses Berlin for a user without a gym (AC-6)", async () => {
    await expect(serviceWithCountry(null).getTimeZone("user")).resolves.toBe(
      "Europe/Berlin",
    );
  });

  it("fails loudly on a country the database must not contain", async () => {
    await expect(serviceWithCountry("XX").getTimeZone("user")).rejects.toThrow(
      "unsupported country code",
    );
  });
});
