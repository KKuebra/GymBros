import type { MatchService } from "../../match-chat/match.service";
import type { LikedPeopleService } from "../liked-people.service";
import { LikesService } from "../likes.service";
import type { SwipeRepository } from "../swipe.repository";

const VIEWER = "viewer";
const TARGET = "target";

interface Setup {
  own?: string | null;
  theirs?: string | undefined;
  matchId?: string;
}

function setup({ own = "like", theirs, matchId }: Setup = {}) {
  const repository = {
    findDecision: jest.fn((swiper: string) =>
      Promise.resolve(swiper === VIEWER ? (own ?? undefined) : theirs),
    ),
    deleteLike: jest.fn().mockResolvedValue(undefined),
    turnLikeIntoSkip: jest.fn().mockResolvedValue(undefined),
  };
  const matches = {
    findMatchIdsByPartner: jest
      .fn()
      .mockResolvedValue(new Map(matchId ? [[TARGET, matchId]] : [])),
    endBetween: jest.fn().mockResolvedValue(undefined),
  };
  const service = new LikesService(
    repository as unknown as SwipeRepository,
    {} as unknown as LikedPeopleService,
    matches as unknown as MatchService,
  );
  return { service, repository, matches };
}

describe("LikesService.withdraw", () => {
  it("deletes a like without a match so the person may return to the deck", async () => {
    const { service, repository, matches } = setup();

    await service.withdraw(VIEWER, TARGET);

    expect(repository.deleteLike).toHaveBeenCalledWith(VIEWER, TARGET);
    expect(repository.turnLikeIntoSkip).not.toHaveBeenCalled();
    expect(matches.endBetween).toHaveBeenCalledWith(VIEWER, TARGET);
  });

  it("ends the match and turns the like into a skip when matched", async () => {
    const { service, repository, matches } = setup({
      theirs: "like",
      matchId: "match-1",
    });

    await service.withdraw(VIEWER, TARGET);

    expect(matches.endBetween).toHaveBeenCalledWith(VIEWER, TARGET);
    expect(repository.turnLikeIntoSkip).toHaveBeenCalledWith(VIEWER, TARGET);
    expect(repository.deleteLike).not.toHaveBeenCalled();
  });

  it("keeps the pair apart when the match already ended but the other liked too", async () => {
    const { service, repository } = setup({ theirs: "like" });

    await service.withdraw(VIEWER, TARGET);

    expect(repository.turnLikeIntoSkip).toHaveBeenCalledWith(VIEWER, TARGET);
  });

  it("answers 404 when the viewer did not like the person", async () => {
    const { service } = setup({ own: null });

    await expect(service.withdraw(VIEWER, TARGET)).rejects.toMatchObject({
      status: 404,
    });
  });

  it("answers 404 when the viewer skipped the person", async () => {
    const { service } = setup({ own: "skip" });

    await expect(service.withdraw(VIEWER, TARGET)).rejects.toMatchObject({
      status: 404,
    });
  });
});
