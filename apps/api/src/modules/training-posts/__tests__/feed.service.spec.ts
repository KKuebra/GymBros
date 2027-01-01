import type { PublicCardService } from "../../profile/public-card.service";
import { FeedService } from "../feed.service";
import type { PostAccess } from "../post-access";
import type { TrainingPostsRepository } from "../training-posts.repository";

const VIEWER = "viewer";
const TODAY = { day: "2027-01-16", timeZone: "Asia/Bangkok" };

function setup() {
  const repository = { listForDay: jest.fn().mockResolvedValue([]) };
  const access = {
    requireComplete: jest.fn().mockResolvedValue(undefined),
    communityDayOf: jest.fn().mockResolvedValue(TODAY),
    requirePostedOn: jest.fn().mockResolvedValue(undefined),
    visibleAuthorIds: jest.fn().mockResolvedValue([VIEWER]),
  };
  const cards = { getPublicCards: jest.fn().mockResolvedValue(new Map()) };
  const feeds = new FeedService(
    repository as unknown as TrainingPostsRepository,
    access as unknown as PostAccess,
    cards as unknown as PublicCardService,
  );
  return { feeds, repository, access };
}

describe("FeedService", () => {
  it("sends the viewer's time zone with an empty feed (AC-7)", async () => {
    const { feeds } = setup();
    await expect(feeds.getFeed(VIEWER, 30)).resolves.toEqual({
      ...TODAY,
      items: [],
    });
  });

  it("uses one resolved day for the lock and the filter", async () => {
    const { feeds, repository, access } = setup();

    await feeds.getFeed(VIEWER, 30);

    expect(access.communityDayOf).toHaveBeenCalledTimes(1);
    expect(access.requirePostedOn).toHaveBeenCalledWith(VIEWER, TODAY.day);
    expect(repository.listForDay).toHaveBeenCalledWith(TODAY.day, [VIEWER], 30);
  });
});
