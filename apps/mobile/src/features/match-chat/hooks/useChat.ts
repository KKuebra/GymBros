import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  fetchMessages,
  putReadMarker,
  sendMessage,
} from "../api/match-chat.api";
import { newClientMessageId } from "../model/client-message-id";
import { canSend, newestPartnerMessage } from "../model/messages";
import { CHAT_SUMMARY_KEY, MATCHES_KEY, POLL_INTERVAL_MS } from "./useMatches";

export function useChat(matchId: string) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const pendingId = useRef(newClientMessageId());
  const lastMarked = useRef<string | undefined>(undefined);

  const messages = useInfiniteQuery({
    queryKey: ["messages", matchId],
    queryFn: ({ pageParam }) => fetchMessages(matchId, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    refetchInterval: POLL_INTERVAL_MS,
  });
  const items = messages.data?.pages.flatMap((page) => page.items) ?? [];

  const newestPartnerId = newestPartnerMessage(items)?.id;
  useEffect(() => {
    // Tell the API what I have read so the unread badge goes away.
    if (newestPartnerId === undefined || newestPartnerId === lastMarked.current)
      return;
    lastMarked.current = newestPartnerId;
    putReadMarker(matchId, newestPartnerId)
      .then(() => queryClient.invalidateQueries({ queryKey: MATCHES_KEY }))
      .then(() => queryClient.invalidateQueries({ queryKey: CHAT_SUMMARY_KEY }))
      // A missed read marker only leaves a badge visible; the next poll retries via a new message.
      .catch(() => (lastMarked.current = undefined));
  }, [newestPartnerId, matchId, queryClient]);

  const send = useMutation({
    mutationFn: () => sendMessage(matchId, pendingId.current, draft.trim()),
    onSuccess: async () => {
      pendingId.current = newClientMessageId();
      setDraft("");
      await queryClient.invalidateQueries({ queryKey: ["messages", matchId] });
      await queryClient.invalidateQueries({ queryKey: MATCHES_KEY });
    },
  });

  return { messages, items, draft, setDraft, send, canSend: canSend(draft) };
}
