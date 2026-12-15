import {
  EMPTY_FORM,
  filterFromForm,
  formFromFilter,
  isRangeValid,
  restrictsDeck,
} from "../model/filter-form";

describe("filter form", () => {
  it("starts empty without a saved filter", () => {
    expect(formFromFilter(null)).toEqual(EMPTY_FORM);
  });

  it("restores a saved filter with a level range", () => {
    const form = formFromFilter({
      sportId: "bodybuilding",
      disciplineId: null,
      levelFrom: 2,
      levelTo: 3,
      goals: ["muscle_gain"],
    });

    expect(form).toEqual({
      sportId: "bodybuilding",
      disciplineId: undefined,
      levelMode: "range",
      levelFrom: 2,
      levelTo: 3,
      goals: ["muscle_gain"],
    });
  });

  it("restores a saved sport without a level range as any level", () => {
    const form = formFromFilter({
      sportId: "hyrox",
      disciplineId: null,
      levelFrom: null,
      levelTo: null,
      goals: [],
    });

    expect(form).toEqual({ ...EMPTY_FORM, sportId: "hyrox" });
  });

  it("sends no level range without a sport", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      levelMode: "range",
      levelFrom: 2,
      goals: ["strength"],
    });

    expect(request).toEqual({
      sportId: null,
      disciplineId: null,
      levelFrom: null,
      levelTo: null,
      goals: ["strength"],
    });
  });

  it("sends a sport alone when every level is fine", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      sportId: "martial",
      levelFrom: 2,
    });

    expect(request).toEqual({
      sportId: "martial",
      disciplineId: null,
      levelFrom: null,
      levelTo: null,
      goals: [],
    });
  });

  it("sends the level range with a sport when it is switched on", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      sportId: "martial",
      levelMode: "range",
      levelFrom: 2,
    });

    expect(request).toMatchObject({
      sportId: "martial",
      levelFrom: 2,
      levelTo: 3,
    });
  });

  it("sends the chosen discipline with its sport and the range applies to it", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      sportId: "martial",
      disciplineId: "boxing",
      levelMode: "range",
      levelFrom: 2,
    });

    expect(request).toEqual({
      sportId: "martial",
      disciplineId: "boxing",
      levelFrom: 2,
      levelTo: 3,
      goals: [],
    });
  });

  it("restores a saved discipline", () => {
    const form = formFromFilter({
      sportId: "martial",
      disciplineId: "bjj",
      levelFrom: null,
      levelTo: null,
      goals: [],
    });

    expect(form).toMatchObject({ sportId: "martial", disciplineId: "bjj" });
  });

  it("rejects a reversed range only when a sport and a range are chosen", () => {
    const reversed = {
      ...EMPTY_FORM,
      levelMode: "range",
      levelFrom: 3,
      levelTo: 1,
    } as const;

    expect([
      isRangeValid(reversed),
      isRangeValid({ ...reversed, sportId: "endurance" }),
      isRangeValid({ ...reversed, sportId: "endurance", levelMode: "any" }),
    ]).toEqual([true, false, true]);
  });

  it("accepts a range of one level", () => {
    const single = {
      ...EMPTY_FORM,
      sportId: "endurance",
      levelMode: "range",
      levelFrom: 3,
    } as const;

    expect(isRangeValid(single)).toBe(true);
  });

  it("restricts the deck by sport or goals", () => {
    expect(restrictsDeck(EMPTY_FORM)).toBe(false);
    expect(restrictsDeck({ ...EMPTY_FORM, sportId: "martial" })).toBe(true);
    expect(restrictsDeck({ ...EMPTY_FORM, goals: ["strength"] })).toBe(true);
  });
});
