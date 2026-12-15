import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { ProfilePhoto } from "@/features/profile";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import { Button } from "@/shared/ui";
import type { LikedPerson } from "../api/likes.api";

const AVATAR_SIZE = 48;

type LikeRowProps = {
  readonly person: LikedPerson;
  readonly busy: boolean;
  readonly onWithdraw: () => void;
};

/** One liked person: photo, name, studio, match status and the way to withdraw. */
export function LikeRow({ person, busy, onWithdraw }: LikeRowProps) {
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
        <Text style={styles.detail}>
          {t(person.matched ? "likes.matched" : "likes.notMatched")}
        </Text>
      </View>
      <Button
        label={t("likes.withdraw")}
        variant="text"
        disabled={busy}
        onPress={onWithdraw}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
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
