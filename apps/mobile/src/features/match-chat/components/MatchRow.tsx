import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  color,
  fontSize,
  fontWeight,
  radius,
  size,
  space,
} from "@/shared/theme";
import type { MatchListItem } from "../api/match-chat.api";
import { Avatar } from "./Avatar";

type MatchRowProps = {
  readonly match: MatchListItem;
  readonly onPress: () => void;
};

function previewOf(match: MatchListItem, t: TFunction): string {
  const last = match.lastMessage;
  if (last === null) return t("match.list.newMatch");
  return last.author === "me"
    ? t("match.list.me", { text: last.bodyPreview })
    : last.bodyPreview;
}

export function MatchRow({ match, onPress }: MatchRowProps) {
  const { t } = useTranslation();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <Avatar name={match.partner.displayName} photo={match.partner.photo} />
      <View style={styles.texts}>
        <Text style={styles.name}>{match.partner.displayName}</Text>
        <Text numberOfLines={1} style={styles.preview}>
          {previewOf(match, t)}
        </Text>
      </View>
      {match.unreadCount > 0 && (
        <Text style={styles.unread}>
          {t("match.list.unread", { count: match.unreadCount })}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    minHeight: size.touch.min,
    paddingVertical: space[2],
    borderBottomWidth: 1,
    borderBottomColor: color.border.decorative,
  },
  texts: { flex: 1 },
  name: {
    color: color.text.primary,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
  preview: { color: color.text.secondary, fontSize: fontSize.caption },
  unread: {
    overflow: "hidden",
    paddingVertical: 2,
    paddingHorizontal: space[2],
    borderRadius: radius.pill,
    backgroundColor: color.accent.default,
    color: color.text.onAccent,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.heavy,
  },
});
