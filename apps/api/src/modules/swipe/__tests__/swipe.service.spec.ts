import type { MatchService } from "../../match-chat/match.service";
import type { VisibilityService } from "../../visibility/visibility.service";
import { SwipeService } from "../swipe.service";
import type { SwipeRepository } from "../swipe.repository";

const VIEWER = "viewer";
const TARGET = "target";
const MATCH = {
  matchId: "match-1",
  partner: { displayName: "Target", photo: null },
};

interface Setup {
  decisions?: Record<string, string>;
  complete?: boolean;
  visible?: boolean;
}

function setup({
  decisions = {},
  complete = true,
  visible = true,
}: Setup = {}) {
  const repository = {
    findDecision: jest.fn((swiper: string, target: string) =>
      Promise.resolve(decisions[`${swiper}>${target}`]),
    ),
    insertDecision: jest.fn().mockResolvedValue(true),
  };
  const visibility = {
    isComplete: jest.fn().mockResolvedValue(complete),
    canSeeProfile: jest.fn().mockResolvedValue(visible),
  };
  const matches = {
    createMatch: jest.fn().mockResolvedValue(MATCH),
    findMatchBetween: jest.fn().mockResolvedValue(MATCH),
  };
  const service = new SwipeService(
    repository as unknown as SwipeRepository,
    visibility as unknown as VisibilityService,
    matches as unknown as MatchService,
  );
  return { service, repository, matches };
}

describe("SwipeService.decide", () => {
  it("stores a skip without a match", async () => {
    const { service, repository, matches } = setup();

    const result = await service.decide(VIEWER, TARGET, "skip");

    expect(result).toEqual({
      response: { decision: "skip", match: null },
      created: true,
    });
    expect(repository.insertDecision).toHaveBeenCalledWith(
      VIEWER,
      TARGET,
      "skip",
    );
    expect(matches.createMatch).not.toHaveBeenCalled();
  });

  it("creates no match when the other person has not liked back", async () => {
    const { service, matches } = setup();

    const result = await service.decide(VIEWER, TARGET, "like");

    expect(result.response.match).toBeNull();
    expect(matches.createMatch).not.toHaveBeenCalled();
  });

  it("creates the match on a mutual like", async () => {
    const { service, matches } = setup({
      decisions: { [`${TARGET}>${VIEWER}`]: "like" },
    });

    const result = await service.decide(VIEWER, TARGET, "like");

    expect(result.response.match).toEqual(MATCH);
    expect(matches.createMatch).toHaveBeenCalledWith(VIEWER, TARGET);
  });

  it("does not match when the other person skipped", async () => {
    const { service } = setup({
      decisions: { [`${TARGET}>${VIEWER}`]: "skip" },
    });

    const result = await service.decide(VIEWER, TARGET, "like");

    expect(result.response.match).toBeNull();
  });

  it("answers an identical replay without storing again", async () => {
    const { service, repository } = setup({
      decisions: { [`${VIEWER}>${TARGET}`]: "like" },
    });

    const result = await service.decide(VIEWER, TARGET, "like");

    expect(result).toEqual({
      response: { decision: "like", match: MATCH },
      created: false,
    });
    expect(repository.insertDecision).not.toHaveBeenCalled();
  });

  it("rejects a different decision for the same person", async () => {
    const { service } = setup({
      decisions: { [`${VIEWER}>${TARGET}`]: "like" },
    });

    await expect(service.decide(VIEWER, TARGET, "skip")).rejects.toMatchObject({
      code: "ALREADY_DECIDED",
    });
  });

  it("answers 404 for a person the viewer cannot see", async () => {
    const { service } = setup({ visible: false });

    await expect(service.decide(VIEWER, TARGET, "like")).rejects.toMatchObject({
      status: 404,
    });
  });

  it("refuses an incomplete viewer", async () => {
    const { service } = setup({ complete: false });

    await expect(service.decide(VIEWER, TARGET, "like")).rejects.toMatchObject({
      code: "ONBOARDING_INCOMPLETE",
    });
  });
});
