import { SPORT_CATEGORIES, type SportCategory } from "@gymbro/shared";

describe("@gymbro/shared contract", () => {
  it("AC-6 the app imports a constant and a type from @gymbro/shared", () => {
    const category: SportCategory = "boxing";

    expect(SPORT_CATEGORIES).toContain(category);
  });
});
