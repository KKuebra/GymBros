import { PROFILE_TEXT_MAX_LENGTH } from "@gymbro/shared";
import { findSeekingFocusErrors } from "../../../modules/profile/domain/profile-details";
import { resolveSubmission } from "../../../modules/level-form/domain/submission";
import { toRequest } from "../demo-assessment-request";
import { DEMO_USERS } from "../demo-data";
import { DEMO_POSTS } from "../demo-posts";

describe("demo data", () => {
  it("has 60 to 80 users with unique emails and names", () => {
    const emails = new Set(DEMO_USERS.map((user) => user.email));
    const names = new Set(DEMO_USERS.map((user) => user.displayName));

    expect(DEMO_USERS.length).toBeGreaterThanOrEqual(60);
    expect(DEMO_USERS.length).toBeLessThanOrEqual(80);
    expect(emails.size).toBe(DEMO_USERS.length);
    expect(names.size).toBe(DEMO_USERS.length);
  });

  it("keeps every profile text within the limit", () => {
    const texts = DEMO_USERS.flatMap((user) => [
      user.strengthText ?? "",
      user.seekingText ?? "",
    ]);

    expect(
      texts.filter((text) => text.length > PROFILE_TEXT_MAX_LENGTH),
    ).toEqual([]);
  });

  it("uses only valid sports, disciplines and seeking focus entries", () => {
    const errors = DEMO_USERS.flatMap((user) => [
      ...findSeekingFocusErrors(user.seekingFocus),
      ...user.assessments.flatMap((assessment) => {
        const result = resolveSubmission(toRequest(assessment));
        return result.ok ? [] : result.errors;
      }),
    ]);

    expect(errors).toEqual([]);
  });

  it("covers open levels, all gym kinds and several users who like everyone", () => {
    const hasOpenLevel = DEMO_USERS.some((user) =>
      user.assessments.some((assessment) => assessment.followUp === null),
    );
    const wellpass = DEMO_USERS.filter((user) => user.gym === null);

    expect(hasOpenLevel).toBe(true);
    expect(wellpass.length).toBeGreaterThan(10);
    expect(
      DEMO_USERS.filter((user) => user.likesEveryone).length,
    ).toBeGreaterThan(5);
  });

  it("gives a good share of the users a post for today, each user at most one", () => {
    const authors = DEMO_POSTS.map((post) => post.email);
    const known = new Set(DEMO_USERS.map((user) => user.email));

    expect(new Set(authors).size).toBe(authors.length);
    expect(authors.every((email) => known.has(email))).toBe(true);
    expect(authors.length).toBeGreaterThan(DEMO_USERS.length / 3);
  });
});
