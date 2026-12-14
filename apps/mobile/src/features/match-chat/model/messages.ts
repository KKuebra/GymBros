import type { Message } from "../api/match-chat.api";

export const MAX_MESSAGE_LENGTH = 1000;

/** Newest message written by the partner (list is newest first); the read marker target. */
export function newestPartnerMessage(
  messages: readonly Message[],
): Message | undefined {
  return messages.find((message) => message.author === "partner");
}

/** A draft can be sent when it has text after trimming and is not too long. */
export function canSend(draft: string): boolean {
  const length = Array.from(draft.trim()).length;
  return length > 0 && length <= MAX_MESSAGE_LENGTH;
}
