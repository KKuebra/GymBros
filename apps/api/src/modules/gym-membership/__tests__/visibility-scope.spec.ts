import { visibilityScopeOf } from "../domain/visibility-scope";

describe("visibilityScopeOf (D39)", () => {
  it("lets a Wellpass user see Wellpass users and Wellpass gym members", () => {
    const scope = visibilityScopeOf({
      gymId: null,
      hasWellpass: true,
      gymIsWellpass: false,
    });
    expect(scope).toEqual({
      gymId: null,
      wellpassUsers: true,
      wellpassGymMembers: true,
    });
  });

  it("lets a member of a Wellpass gym see the own gym and Wellpass users", () => {
    const scope = visibilityScopeOf({
      gymId: "gym-1",
      hasWellpass: false,
      gymIsWellpass: true,
    });
    expect(scope).toEqual({
      gymId: "gym-1",
      wellpassUsers: true,
      wellpassGymMembers: false,
    });
  });

  it("limits a member of a non-Wellpass gym to the own gym", () => {
    const scope = visibilityScopeOf({
      gymId: "gym-2",
      hasWellpass: false,
      gymIsWellpass: false,
    });
    expect(scope).toEqual({
      gymId: "gym-2",
      wellpassUsers: false,
      wellpassGymMembers: false,
    });
  });
});
