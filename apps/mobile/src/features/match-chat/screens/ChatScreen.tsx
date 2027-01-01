import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ProfileTexts, hasProfileDetails } from "@/features/profile";
import { errorMessage } from "@/shared/lib";
import { color, space } from "@/shared/theme";
import { BodyText, StateView } from "@/shared/ui";
import { ChatHeader } from "../components/ChatHeader";
import { Composer } from "../components/Composer";
import { MessageList } from "../components/MessageList";
import { useChat } from "../hooks/useChat";
import { useEndMatch } from "../hooks/useEndMatch";
import { useMatch } from "../hooks/useMatches";

function ChatBody({
  chat,
  partnerName,
}: {
  readonly chat: ReturnType<typeof useChat>;
  readonly partnerName: string;
}) {
  const { t } = useTranslation();
  const { messages, send } = chat;
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {messages.isError ? (
        <BodyText tone="error">{t("match.chat.loadError")}</BodyText>
      ) : (
        <MessageList
          messages={chat.items}
          partnerName={partnerName}
          onEndReached={() =>
            messages.hasNextPage && void messages.fetchNextPage()
          }
        />
      )}
      <Composer
        draft={chat.draft}
        onChange={chat.setDraft}
        onSend={() => send.mutate()}
        canSend={chat.canSend}
        sending={send.isPending}
        error={send.isError ? errorMessage(send.error, t) : undefined}
      />
    </KeyboardAvoidingView>
  );
}

export function ChatScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { matchId = "" } = useLocalSearchParams<{ matchId?: string }>();
  const match = useMatch(matchId);
  const chat = useChat(matchId);
  const endMatch = useEndMatch(matchId);

  if (match.isError) {
    return (
      <StateView
        kind="empty"
        message={t("match.chat.gone")}
        actionLabel={t("common.back")}
        onAction={() => router.back()}
      />
    );
  }
  const partner = match.data?.partner;
  if (partner === undefined)
    return <StateView kind="loading" message={t("common.loading")} />;

  return (
    <SafeAreaView style={styles.screen}>
      <ChatHeader
        name={partner.displayName}
        photo={partner.photo}
        onBack={() => router.back()}
        onEnd={endMatch}
      />
      {hasProfileDetails(partner) && (
        <View style={styles.about}>
          <ProfileTexts details={partner} />
        </View>
      )}
      <ChatBody chat={chat} partnerName={partner.displayName} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
  about: { paddingHorizontal: space[3], paddingVertical: space[1] },
});
