import {
  findSeekingFocusErrors,
  toProfileDetails,
} from "../domain/profile-details";

describe("findSeekingFocusErrors", () => {
  it("accepts sports, all-discipline entries and catalogue disciplines", () => {
    expect(
      findSeekingFocusErrors([
        { sportId: "hyrox", disciplineId: null },
        { sportId: "martial", disciplineId: null },
        { sportId: "martial", disciplineId: "boxing" },
      ]),
    ).toEqual([]);
  });

  it("rejects an unknown discipline and a discipline of a sport without any", () => {
    expect(
      findSeekingFocusErrors([
        { sportId: "martial", disciplineId: "curling" },
        { sportId: "hyrox", disciplineId: "boxing" },
      ]),
    ).toEqual([
      { field: "seekingFocus[0].disciplineId", code: "INVALID_VALUE" },
      { field: "seekingFocus[1].disciplineId", code: "NOT_ALLOWED" },
    ]);
  });

  it("rejects the same entry twice", () => {
    expect(
      findSeekingFocusErrors([
        { sportId: "martial", disciplineId: "bjj" },
        { sportId: "martial", disciplineId: "bjj" },
      ]),
    ).toEqual([{ field: "seekingFocus[1]", code: "DUPLICATE" }]);
  });
});

describe("toProfileDetails", () => {
  it("maps stored rows to the contract in catalogue order and drops unknown sports", () => {
    const details = toProfileDetails({
      strengthText: "Boxen",
      seekingText: null,
      seekingFocus: [
        { sportId: "martial", disciplineId: "bjj" },
        { sportId: "retired-sport", disciplineId: "" },
        { sportId: "martial", disciplineId: "" },
        { sportId: "fitness", disciplineId: "" },
      ],
    });

    expect(details).toEqual({
      strengthText: "Boxen",
      seekingText: null,
      seekingFocus: [
        { sportId: "fitness", disciplineId: null },
        { sportId: "martial", disciplineId: null },
        { sportId: "martial", disciplineId: "bjj" },
      ],
    });
  });
});
