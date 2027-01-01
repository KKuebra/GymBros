import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet } from "react-native";
import { space } from "@/shared/theme";
import { BodyText } from "@/shared/ui";
import type { Message } from "../api/match-chat.api";
import { MessageBubble } from "./MessageBubble";

type MessageListProps = {
  readonly messages: readonly Message[];
  readonly partnerName: string;
  readonly onEndReached: () => void;
};

/** Inverted list: the API delivers newest first, so the newest sits at the bottom. */
export function MessageList({
  messages,
  partnerName,
  onEndReached,
}: MessageListProps) {
  const { t } = useTranslation();
  return (
    <FlatList
      inverted
      style={styles.list}
      contentContainerStyle={styles.content}
      data={messages}
      keyExtractor={(message) => message.id}
      renderItem={({ item }) => (
        <MessageBubble message={item} partnerName={partnerName} />
      )}
      onEndReached={onEndReached}
      ListEmptyComponent={
        <BodyText tone="secondary">{t("match.chat.empty")}</BodyText>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { padding: space[3] },
});
