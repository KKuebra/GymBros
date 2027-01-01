import type { Message } from "../api/match-chat.api";
import { newClientMessageId } from "../model/client-message-id";
import { canSend, newestPartnerMessage } from "../model/messages";

const message = (id: string, author: Message["author"]): Message => ({
  id,
  author,
  body: "hi",
  createdAt: "2026-12-14T10:00:00Z",
  clientMessageId: null,
});

describe("chat model", () => {
  it("finds the newest partner message in a newest-first list", () => {
    const list = [
      message("3", "me"),
      message("2", "partner"),
      message("1", "partner"),
    ];

    expect(newestPartnerMessage(list)?.id).toBe("2");
  });

  it("finds no partner message when only I wrote", () => {
    expect(newestPartnerMessage([message("1", "me")])).toBeUndefined();
  });

  it("generates ids the API accepts", () => {
    expect(newClientMessageId()).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
  });

  it("allows only drafts with 1 to 1000 characters after trimming", () => {
    expect(canSend("   ")).toBe(false);
    expect(canSend(" hallo ")).toBe(true);
    expect(canSend("a".repeat(1000))).toBe(true);
    expect(canSend("a".repeat(1001))).toBe(false);
  });
});
