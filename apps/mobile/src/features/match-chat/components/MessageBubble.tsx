import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { color, fontSize, radius, space } from "@/shared/theme";
import type { Message } from "../api/match-chat.api";

type MessageBubbleProps = {
  readonly message: Message;
  readonly partnerName: string;
};

const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** Author is also text ("Du" / name), so the side is not the only signal. */
export function MessageBubble({ message, partnerName }: MessageBubbleProps) {
  const { t } = useTranslation();
  const mine = message.author === "me";
  return (
    <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
      <Text style={[styles.author, mine && styles.onAccent]}>
        {mine ? t("match.chat.me") : partnerName}
      </Text>
      <Text style={[styles.body, mine && styles.onAccent]}>{message.body}</Text>
      <Text style={[styles.time, mine && styles.onAccent]}>
        {timeOf(message.createdAt)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: "80%",
    padding: space[3],
    borderRadius: radius.m,
    marginVertical: space[1],
  },
  mine: {
    alignSelf: "flex-end",
    backgroundColor: color.accent.default,
    borderBottomRightRadius: radius.s / 4,
  },
  theirs: {
    alignSelf: "flex-start",
    backgroundColor: color.surface.raised,
    borderBottomLeftRadius: radius.s / 4,
  },
  author: { color: color.text.secondary, fontSize: fontSize.caption },
  body: { color: color.text.primary, fontSize: fontSize.body },
  time: {
    color: color.text.secondary,
    fontSize: fontSize.caption,
    alignSelf: "flex-end",
  },
  onAccent: { color: color.text.onAccent },
});
