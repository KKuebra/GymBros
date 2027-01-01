import { Injectable } from "@nestjs/common";
import type {
  MatchCreated,
  MatchDetail,
  MatchListItem,
  MatchListResponse,
} from "@gymbro/shared";
import { NotFoundError } from "../../common/problem/domain-error";
import { PublicCardService } from "../profile/public-card.service";
import type { PublicCard } from "../profile/public-card.service";
import { decodeCursor, encodeCursor } from "./domain/cursor";
import { toPreview } from "./domain/message-body";
import { MatchRepository } from "./match.repository";
import type { LastMessageRow, MatchSummaryRow } from "./match.repository";

interface ListItemParts {
  readonly userId: string;
  readonly row: MatchSummaryRow;
  readonly card: PublicCard;
  readonly last: LastMessageRow | undefined;
  readonly unreadCount: number;
}

@Injectable()
export class MatchService {
  constructor(
    private readonly repository: MatchRepository,
    private readonly cards: PublicCardService,
  ) {}

  /** Called by swipe on a mutual like. Idempotent: returns the existing match of the pair. */
  async createMatch(userA: string, userB: string): Promise<MatchCreated> {
    const matchId = await this.repository.createOrGet(userA, userB);
    return this.toMatchCreated(matchId, userB);
  }

  /** The match between two users, if any (for replayed swipes). */
  async findMatchBetween(
    userA: string,
    userB: string,
  ): Promise<MatchCreated | undefined> {
    const matchId = await this.repository.findBetween(userA, userB);
    return matchId ? this.toMatchCreated(matchId, userB) : undefined;
  }

  /** Match id per partner for all active matches of the user. */
  findMatchIdsByPartner(userId: string): Promise<Map<string, string>> {
    return this.repository.findMatchIdsByPartner(userId);
  }

  /** Ends the match of two users, if there is one (same effect as `end`). */
  async endBetween(userA: string, userB: string): Promise<void> {
    const matchId = await this.repository.findBetween(userA, userB);
    if (matchId) await this.repository.delete(matchId);
  }

  async list(
    userId: string,
    limit: number,
    cursor?: string,
  ): Promise<MatchListResponse> {
    const decoded = cursor ? decodeCursor(cursor, "cursor") : undefined;
    const rows = await this.repository.queryPage({
      userId,
      limit,
      cursor: decoded,
    });
    const items = await this.toListItems(userId, rows);
    const last = rows.at(-1);
    const hasMore = rows.length === limit && last !== undefined;
    return {
      items,
      nextCursor: hasMore
        ? encodeCursor({ timestamp: last.lastActivityAt, id: last.matchId })
        : null,
    };
  }

  async get(userId: string, matchId: string): Promise<MatchDetail> {
    const summary = await this.repository.findSummary(matchId, userId);
    if (!summary) throw new NotFoundError();
    const card = (await this.cards.getPublicCards([summary.partnerId])).get(
      summary.partnerId,
    );
    if (!card) throw new NotFoundError();
    return {
      matchId: summary.matchId,
      createdAt: summary.createdAt.toISOString(),
      status: "active",
      partner: {
        displayName: card.displayName,
        photo: card.photo,
        gymName: card.gymName,
        ratings: card.ratings,
        strengthText: card.strengthText,
        seekingFocus: card.seekingFocus,
        seekingText: card.seekingText,
      },
    };
  }

  /** Unmatch for both sides; messages go with the match. */
  async end(userId: string, matchId: string): Promise<void> {
    await this.requirePartnerId(matchId, userId);
    await this.repository.delete(matchId);
  }

  countMatchesWithUnread(userId: string): Promise<number> {
    return this.repository.countMatchesWithUnread(userId);
  }

  /** The other member, or `404` for unknown matches and non-members alike. */
  async requirePartnerId(matchId: string, userId: string): Promise<string> {
    const partnerId = await this.repository.findPartnerId(matchId, userId);
    if (!partnerId) throw new NotFoundError();
    return partnerId;
  }

  /** Moves the member's read marker forward, never back. */
  advanceReadMarker(
    matchId: string,
    userId: string,
    readUntil: Date,
  ): Promise<void> {
    return this.repository.advanceReadMarker(matchId, userId, readUntil);
  }

  private async toMatchCreated(
    matchId: string,
    partnerId: string,
  ): Promise<MatchCreated> {
    const card = (await this.cards.getPublicCards([partnerId])).get(partnerId);
    if (!card) throw new NotFoundError();
    return {
      matchId,
      partner: { displayName: card.displayName, photo: card.photo },
    };
  }

  private async toListItems(
    userId: string,
    rows: readonly MatchSummaryRow[],
  ): Promise<MatchListItem[]> {
    if (rows.length === 0) return [];
    const matchIds = rows.map((row) => row.matchId);
    const [cards, lastMessages, unread] = await Promise.all([
      this.cards.getPublicCards(rows.map((row) => row.partnerId)),
      this.repository.lastMessages(matchIds),
      this.repository.unreadCounts(userId, matchIds),
    ]);
    const lastByMatch = new Map(
      lastMessages.map((message) => [message.matchId, message]),
    );
    return rows.flatMap((row) => {
      const card = cards.get(row.partnerId);
      if (!card) return [];
      const last = lastByMatch.get(row.matchId);
      return [
        toListItem({
          userId,
          row,
          card,
          last,
          unreadCount: unread.get(row.matchId) ?? 0,
        }),
      ];
    });
  }
}

function toListItem(parts: ListItemParts): MatchListItem {
  const { userId, row, card, last, unreadCount } = parts;
  return {
    matchId: row.matchId,
    createdAt: row.createdAt.toISOString(),
    lastActivityAt: row.lastActivityAt.toISOString(),
    status: "active",
    partner: { displayName: card.displayName, photo: card.photo },
    lastMessage: last
      ? {
          author: last.senderId === userId ? "me" : "partner",
          bodyPreview: toPreview(last.body),
          createdAt: last.createdAt.toISOString(),
        }
      : null,
    unreadCount,
  };
}
