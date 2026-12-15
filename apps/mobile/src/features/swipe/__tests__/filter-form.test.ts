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

  it("restores a saved filter", () => {
    const form = formFromFilter({
      category: "bodybuilding",
      levelFrom: "intermediate",
      levelTo: "pro",
      goals: ["muscle_gain"],
    });

    expect(form).toEqual({
      category: "bodybuilding",
      levelFrom: "intermediate",
      levelTo: "pro",
      goals: ["muscle_gain"],
    });
  });

  it("sends no level range without a sport", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      levelFrom: "intermediate",
      goals: ["strength"],
    });

    expect(request).toEqual({
      category: null,
      levelFrom: null,
      levelTo: null,
      goals: ["strength"],
    });
  });

  it("sends the level range with a sport", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      category: "boxing",
      levelFrom: "intermediate",
    });

    expect(request).toMatchObject({
      category: "boxing",
      levelFrom: "intermediate",
      levelTo: "pro",
    });
  });

  it("rejects a reversed range only when a sport is chosen", () => {
    const reversed = {
      ...EMPTY_FORM,
      levelFrom: "pro",
      levelTo: "beginner",
    } as const;

    expect(isRangeValid(reversed)).toBe(true);
    expect(isRangeValid({ ...reversed, category: "cardio" })).toBe(false);
  });

  it("accepts a range of one level", () => {
    const single = {
      ...EMPTY_FORM,
      category: "cardio",
      levelFrom: "pro",
    } as const;

    expect(isRangeValid(single)).toBe(true);
  });

  it("restricts the deck by sport or goals", () => {
    expect(restrictsDeck(EMPTY_FORM)).toBe(false);
    expect(restrictsDeck({ ...EMPTY_FORM, category: "boxing" })).toBe(true);
    expect(restrictsDeck({ ...EMPTY_FORM, goals: ["strength"] })).toBe(true);
  });
});
