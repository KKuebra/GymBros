import { routeForStep } from "../model/entry-route";

describe("routeForStep", () => {
  it.each([
    ["gym", "/onboarding/gym"],
    ["levels", "/onboarding/levels"],
    ["profile", "/onboarding/profile"],
    [null, "/swipe"],
  ] as const)("sends step %p to %s", (step, route) => {
    expect(routeForStep(step)).toBe(route);
  });
});
