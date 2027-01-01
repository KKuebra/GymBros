import type { Clock } from "../../../common/time/clock";
import type { VisibilityService } from "../../visibility/visibility.service";
import { PostAccess } from "../post-access";
import type {
  PostRow,
  TrainingPostsRepository,
} from "../training-posts.repository";

const VIEWER = "viewer";
const AUTHOR = "author";
const NOON = new Date("2026-12-15T11:00:00Z");

function post(overrides: Partial<PostRow> = {}): PostRow {
  return {
    id: "post-1",
    authorId: AUTHOR,
    mediaId: "media-1",
    caption: null,
    day: "2026-12-15",
    createdAt: NOON,
    ...overrides,
  };
}

function setup({
  viewerPostedToday = true,
  canSee = true,
  complete = true,
} = {}) {
  const repository = {
    hasPostOn: jest.fn().mockResolvedValue(viewerPostedToday),
  };
  const visibility = {
    isComplete: jest.fn().mockResolvedValue(complete),
    canSeeProfile: jest.fn().mockResolvedValue(canSee),
    listVisibleUserIds: jest.fn().mockResolvedValue([AUTHOR]),
  };
  const clock: Clock = { now: () => NOON };
  const access = new PostAccess(
    repository as unknown as TrainingPostsRepository,
    visibility as unknown as VisibilityService,
    clock,
  );
  return { access, repository };
}

describe("PostAccess", () => {
  it("locks the feed until the viewer posted today", async () => {
    const { access } = setup({ viewerPostedToday: false });
    await expect(access.requirePostedToday(VIEWER)).rejects.toMatchObject({
      status: 403,
      code: "POST_REQUIRED_TO_SEE_FEED",
    });
  });

  it("asks the repository about today's Berlin day", async () => {
    const { access, repository } = setup();
    await access.requirePostedToday(VIEWER);
    expect(repository.hasPostOn).toHaveBeenCalledWith(VIEWER, "2026-12-15");
  });

  it("rejects an incomplete account", async () => {
    const { access } = setup({ complete: false });
    await expect(access.requireComplete(VIEWER)).rejects.toMatchObject({
      status: 403,
      code: "ONBOARDING_INCOMPLETE",
    });
  });

  it("always shows the viewer's own posts, also from past days", async () => {
    const { access } = setup({ viewerPostedToday: false });
    const own = post({ authorId: VIEWER, day: "2026-12-01" });
    await expect(access.canView(VIEWER, own)).resolves.toBe(true);
  });

  it("shows another person's post from today when unlocked and in scope", async () => {
    const { access } = setup();
    await expect(access.canView(VIEWER, post())).resolves.toBe(true);
  });

  it("hides another person's post while the viewer has not posted today", async () => {
    const { access } = setup({ viewerPostedToday: false });
    await expect(access.canView(VIEWER, post())).resolves.toBe(false);
  });

  it("hides another person's post of a past day", async () => {
    const { access } = setup();
    await expect(
      access.canView(VIEWER, post({ day: "2026-12-14" })),
    ).resolves.toBe(false);
  });

  it("hides another person's post outside the visibility scope", async () => {
    const { access } = setup({ canSee: false });
    await expect(access.canView(VIEWER, post())).resolves.toBe(false);
  });

  it("includes the viewer in the visible authors", async () => {
    const { access } = setup();
    await expect(access.visibleAuthorIds(VIEWER)).resolves.toEqual([
      VIEWER,
      AUTHOR,
    ]);
  });
});
