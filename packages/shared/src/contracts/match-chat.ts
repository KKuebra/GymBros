import type { Photo, SportLevel } from "./common.js";
import type { ProfileDetails } from "./profile.js";

export type MessageAuthor = "me" | "partner";

export interface Message {
  readonly id: string;
  readonly author: MessageAuthor;
  readonly body: string;
  readonly createdAt: string;
  /** Only present on own messages. */
  readonly clientMessageId: string | null;
}

export interface MatchListItem {
  readonly matchId: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly status: "active";
  readonly partner: {
    readonly userId: string;
    readonly displayName: string;
    readonly photo: Photo | null;
  };
  /** `null` = new match without messages. */
  readonly lastMessage: {
    readonly author: MessageAuthor;
    readonly bodyPreview: string;
    readonly createdAt: string;
  } | null;
  readonly unreadCount: number;
}

export interface MatchListResponse {
  readonly items: readonly MatchListItem[];
  readonly nextCursor: string | null;
}

export interface MatchDetail {
  readonly matchId: string;
  readonly createdAt: string;
  readonly status: "active";
  readonly partner: ProfileDetails & {
    readonly userId: string;
    readonly displayName: string;
    readonly photo: Photo | null;
    readonly gymName: string;
    readonly ratings: readonly SportLevel[];
  };
}

export interface MessagePage {
  /** Newest first. */
  readonly items: readonly Message[];
  /** Cursor of the next older page. */
  readonly nextCursor: string | null;
}

export interface SendMessageRequest {
  readonly clientMessageId: string;
  readonly body: string;
}

export interface ReadMarkerRequest {
  readonly lastReadMessageId: string;
}

export interface ChatSummary {
  readonly matchesWithUnread: number;
}
