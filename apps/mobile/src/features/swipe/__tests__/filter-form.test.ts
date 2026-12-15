import {
  clearSports,
  EMPTY_FORM,
  filterFromForm,
  formFromFilter,
  isRangeValid,
  restrictsDeck,
  toggleDiscipline,
  toggleSport,
} from "../model/filter-form";

const NO_SPORT_FILTER = {
  sportIds: [],
  disciplineIds: [],
  levelFrom: null,
  levelTo: null,
  goals: [],
} as const;

describe("filter form", () => {
  it("starts empty without a saved filter", () => {
    expect(formFromFilter(null)).toEqual(EMPTY_FORM);
  });

  it("restores several saved sports, disciplines and a level range", () => {
    const form = formFromFilter({
      sportIds: ["martial", "bodybuilding"],
      disciplineIds: ["boxing"],
      levelFrom: 2,
      levelTo: 3,
      goals: ["muscle_gain"],
    });

    expect(form).toEqual({
      sportIds: ["martial", "bodybuilding"],
      disciplineIds: ["boxing"],
      levelMode: "range",
      levelFrom: 2,
      levelTo: 3,
      goals: ["muscle_gain"],
    });
  });

  it("restores saved sports without a level range as any level", () => {
    const form = formFromFilter({ ...NO_SPORT_FILTER, sportIds: ["hyrox"] });

    expect(form).toEqual({ ...EMPTY_FORM, sportIds: ["hyrox"] });
  });
});

describe("choosing sports and disciplines", () => {
  it("adds sports one by one in catalogue order", () => {
    const form = toggleSport(toggleSport(EMPTY_FORM, "martial"), "fitness");

    expect(form.sportIds).toEqual(["fitness", "martial"]);
  });

  it("removes a sport again when it is tapped twice", () => {
    const form = toggleSport(toggleSport(EMPTY_FORM, "hyrox"), "hyrox");

    expect(form.sportIds).toEqual([]);
  });

  it("drops the disciplines of a deselected sport and keeps the others", () => {
    const form = {
      ...EMPTY_FORM,
      sportIds: ["martial", "endurance"],
      disciplineIds: ["boxing", "running"],
    } as const;

    expect(toggleSport(form, "martial").disciplineIds).toEqual(["running"]);
  });

  it("clears sports and disciplines with 'all'", () => {
    const form = {
      ...EMPTY_FORM,
      sportIds: ["martial"],
      disciplineIds: ["boxing"],
      goals: ["strength"],
    } as const;

    expect(clearSports(form)).toEqual({ ...EMPTY_FORM, goals: ["strength"] });
  });

  it("toggles a discipline on and off", () => {
    const on = toggleDiscipline(EMPTY_FORM, "boxing");
    const off = toggleDiscipline(on, "boxing");

    expect([on.disciplineIds, off.disciplineIds]).toEqual([["boxing"], []]);
  });
});

describe("filterFromForm", () => {
  it("sends no discipline and no level range without a sport", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      disciplineIds: ["boxing"],
      levelMode: "range",
      levelFrom: 2,
      goals: ["strength"],
    });

    expect(request).toEqual({ ...NO_SPORT_FILTER, goals: ["strength"] });
  });

  it("sends sports alone when every level is fine", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      sportIds: ["martial", "hyrox"],
      levelFrom: 2,
    });

    expect(request).toEqual({
      ...NO_SPORT_FILTER,
      sportIds: ["hyrox", "martial"],
    });
  });

  it("sends the level range with sports when it is switched on", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      sportIds: ["martial"],
      levelMode: "range",
      levelFrom: 2,
    });

    expect(request).toMatchObject({ levelFrom: 2, levelTo: 3 });
  });

  it("sends only disciplines of chosen sports, in catalogue order", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      sportIds: ["endurance", "martial"],
      disciplineIds: ["running", "boxing", "swimming", "bjj"],
    });

    expect(request.disciplineIds).toEqual([
      "boxing",
      "bjj",
      "running",
      "swimming",
    ]);
  });

  it("leaves out a discipline whose sport is not chosen", () => {
    const request = filterFromForm({
      ...EMPTY_FORM,
      sportIds: ["hyrox"],
      disciplineIds: ["boxing"],
    });

    expect(request.disciplineIds).toEqual([]);
  });
});

describe("form rules", () => {
  it("rejects a reversed range only when a sport and a range are chosen", () => {
    const reversed = {
      ...EMPTY_FORM,
      levelMode: "range",
      levelFrom: 3,
      levelTo: 1,
    } as const;

    expect([
      isRangeValid(reversed),
      isRangeValid({ ...reversed, sportIds: ["endurance"] }),
      isRangeValid({ ...reversed, sportIds: ["endurance"], levelMode: "any" }),
    ]).toEqual([true, false, true]);
  });

  it("accepts a range of one level", () => {
    const single = {
      ...EMPTY_FORM,
      sportIds: ["endurance"],
      levelMode: "range",
      levelFrom: 3,
    } as const;

    expect(isRangeValid(single)).toBe(true);
  });

  it("restricts the deck by sports or goals", () => {
    expect(restrictsDeck(EMPTY_FORM)).toBe(false);
    expect(restrictsDeck({ ...EMPTY_FORM, sportIds: ["martial"] })).toBe(true);
    expect(restrictsDeck({ ...EMPTY_FORM, goals: ["strength"] })).toBe(true);
  });
});
