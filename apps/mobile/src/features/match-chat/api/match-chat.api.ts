import type {
  ChatSummary,
  MatchDetail,
  MatchListResponse,
  MessagePage,
  Message,
  ReadMarkerRequest,
  SendMessageRequest,
} from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type {
  ChatSummary,
  MatchDetail,
  MatchListItem,
  MatchListResponse,
  Message,
  MessageAuthor as Author,
  MessagePage,
} from "@gymbro/shared";

export function fetchMatches(): Promise<MatchListResponse> {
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
  const payload: SendMessageRequest = { clientMessageId, body };
  return apiRequest(`/matches/${matchId}/messages`, {
    method: "POST",
    body: payload,
  });
}

export function putReadMarker(
  matchId: string,
  lastReadMessageId: string,
): Promise<void> {
  const body: ReadMarkerRequest = { lastReadMessageId };
  return apiRequest(`/matches/${matchId}/read-marker`, { method: "PUT", body });
}

export function deleteMatch(matchId: string): Promise<void> {
  return apiRequest(`/matches/${matchId}`, { method: "DELETE" });
}

export function fetchChatSummary(): Promise<ChatSummary> {
  return apiRequest("/me/chat-summary");
}
