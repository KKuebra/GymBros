import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { CoverPhoto } from "@/features/profile";
import { color, radius, space } from "@/shared/theme";
import { PhotoScrim, RoundButton } from "@/shared/ui";
import type { DeckCard } from "../api/swipe.api";
import { CardInfo } from "./CardInfo";

type DeckCardViewProps = {
  readonly card: DeckCard;
  /** Opens the profile detail (tap on the card or the ⓘ button). */
  readonly onOpen: () => void;
};

/** Variant A deck card: full-bleed photo, info on the dark scrim, ⓘ bottom right. */
export function DeckCardView({ card, onOpen }: DeckCardViewProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("swipe.openProfileOf", {
          name: card.displayName,
        })}
        onPress={onOpen}
        style={StyleSheet.absoluteFill}
      >
        <CoverPhoto name={card.displayName} photo={card.photo} />
        <PhotoScrim variant="card">
          <View style={styles.info}>
            <CardInfo card={card} mode="card" />
          </View>
        </PhotoScrim>
      </Pressable>
      <View style={styles.infoButton}>
        <RoundButton
          icon="information-circle-outline"
          label={t("swipe.openProfile")}
          variant="onPhoto"
          size="s"
          onPress={onOpen}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: "hidden",
    borderRadius: radius.card,
    backgroundColor: color.surface.default,
  },
  info: {
    paddingLeft: space[4],
    paddingRight: space[8],
    paddingBottom: space[4],
  },
  infoButton: { position: "absolute", right: 14, bottom: space[4] },
});
