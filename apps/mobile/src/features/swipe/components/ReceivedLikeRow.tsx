import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { ProfilePhoto } from "@/features/profile";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import { Button } from "@/shared/ui";
import type { ReceivedLike } from "../api/likes.api";

const AVATAR_SIZE = 48;

type ReceivedLikeRowProps = {
  readonly person: ReceivedLike;
  readonly busy: boolean;
  readonly onLikeBack: () => void;
  readonly onSkip: () => void;
};

/** One person who liked the viewer: like back (match) or skip. */
export function ReceivedLikeRow({
  person,
  busy,
  onLikeBack,
  onSkip,
}: ReceivedLikeRowProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <ProfilePhoto
        name={person.displayName}
        photo={person.photo}
        size={AVATAR_SIZE}
      />
      <View style={styles.texts}>
        <Text style={styles.name}>{person.displayName}</Text>
        <Text style={styles.detail}>
          {t("swipe.gym", { name: person.gymName })}
        </Text>
      </View>
      <Button
        label={t("likes.received.skip")}
        variant="text"
        disabled={busy}
        onPress={onSkip}
      />
      <Button
        label={t("likes.received.likeBack")}
        disabled={busy}
        onPress={onLikeBack}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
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
  detail: { color: color.text.secondary, fontSize: fontSize.caption },
});
