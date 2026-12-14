import { apiRequest } from "@/shared/api";
import type { Photo, Rating } from "@/shared/api";

export type Author = "me" | "partner";

export type MatchListItem = {
  readonly matchId: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly partner: {
    readonly displayName: string;
    readonly photo: Photo | null;
  };
  readonly lastMessage: {
    readonly author: Author;
    readonly bodyPreview: string;
    readonly createdAt: string;
  } | null;
  readonly unreadCount: number;
};

export type MatchDetail = {
  readonly matchId: string;
  readonly partner: {
    readonly displayName: string;
    readonly photo: Photo | null;
    readonly gymName: string;
    readonly ratings: readonly Rating[];
  };
};

export type Message = {
  readonly id: string;
  readonly author: Author;
  readonly body: string;
  readonly createdAt: string;
  readonly clientMessageId: string | null;
};

export type MessagePage = {
  readonly items: readonly Message[];
  readonly nextCursor: string | null;
};

export function fetchMatches(): Promise<{
  readonly items: readonly MatchListItem[];
}> {
  return apiRequest("/matches?limit=50");
}

export function fetchMatch(matchId: string): Promise<MatchDetail> {
  return apiRequest(`/matches/${matchId}`);
}

export function fetchMessages(
  matchId: string,
  before: string | null,
): Promise<MessagePage> {
  const cursor = before === null ? "" : `&before=${encodeURIComponent(before)}`;
  return apiRequest(`/matches/${matchId}/messages?limit=30${cursor}`);
}

export function sendMessage(
  matchId: string,
  clientMessageId: string,
  body: string,
): Promise<Message> {
  return apiRequest(`/matches/${matchId}/messages`, {
    method: "POST",
    body: { clientMessageId, body },
  });
}

export function putReadMarker(
  matchId: string,
  lastReadMessageId: string,
): Promise<void> {
  return apiRequest(`/matches/${matchId}/read-marker`, {
    method: "PUT",
    body: { lastReadMessageId },
  });
}

export function deleteMatch(matchId: string): Promise<void> {
  return apiRequest(`/matches/${matchId}`, { method: "DELETE" });
}

export function fetchChatSummary(): Promise<{
  readonly matchesWithUnread: number;
}> {
  return apiRequest("/me/chat-summary");
}
