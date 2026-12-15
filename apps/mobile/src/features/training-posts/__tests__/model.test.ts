import { POST_REQUIRED_CODE } from "@gymbro/shared";
import { ApiError } from "@/shared/api";
import { isFeedLocked } from "../model/feed-state";
import { postDayLabel, postTimeOf } from "../model/post-time";

describe("isFeedLocked", () => {
  it("is true for the lock error of the API", () => {
    const error = new ApiError({ status: 403, code: POST_REQUIRED_CODE });
    expect(isFeedLocked(error)).toBe(true);
  });

  it("is false for other API errors and other values", () => {
    expect(isFeedLocked(new ApiError({ status: 403, code: "FORBIDDEN" }))).toBe(
      false,
    );
    expect(isFeedLocked(new Error("boom"))).toBe(false);
    expect(isFeedLocked(undefined)).toBe(false);
  });
});

describe("post time", () => {
  it("shows the time in Berlin time (winter: UTC+1)", () => {
    expect(postTimeOf("2026-12-15T13:32:00Z")).toBe("14:32");
  });

  it("shows the day as DD.MM.YYYY", () => {
    expect(postDayLabel("2026-12-05")).toBe("05.12.2026");
  });
});
