import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { LevelSummary } from "@/features/level-form";
import { ProfilePhoto, ProfileTexts } from "@/features/profile";
import { GoalSummary } from "@/features/training-goals";
import { color, radius, space } from "@/shared/theme";
import { BodyText, Heading } from "@/shared/ui";
import type { DeckCard } from "../api/swipe.api";

const PHOTO_SIZE = 280;

/** Name and details sit on a solid panel, never directly on the photo (styleguide §4). */
export function DeckCardView({ card }: { readonly card: DeckCard }) {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <ProfilePhoto
        name={card.displayName}
        photo={card.photo}
        size={PHOTO_SIZE}
        variant="full"
        shape="square"
      />
      <View style={styles.panel}>
        <Heading>{card.displayName}</Heading>
        <BodyText tone="secondary">
          {t("swipe.gym", { name: card.gymName })}
        </BodyText>
        <LevelSummary ratings={card.ratings} />
        <ProfileTexts details={card} />
        <GoalSummary goals={card.goals} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    gap: space[3],
    padding: space[4],
    borderRadius: radius.l,
    backgroundColor: color.surface.default,
  },
  panel: {
    alignSelf: "stretch",
    gap: space[1],
    padding: space[3],
    borderRadius: radius.m,
    backgroundColor: color.surface.raised,
  },
});
