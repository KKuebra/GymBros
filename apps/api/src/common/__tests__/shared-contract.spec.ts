import { API_VERSION_PREFIX, type ProblemCode } from "@gymbro/shared";

describe("@gymbro/shared contract", () => {
  it("AC-6 the API imports a constant and a type from @gymbro/shared", () => {
    const code: ProblemCode = "NOT_FOUND";

    expect(API_VERSION_PREFIX).toBe("/v1");
    expect(code).toBe("NOT_FOUND");
  });
});
