import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import type { DeckCard } from "../api/swipe.api";
import { CARD_BADGE_LIMIT, badgeRatings, ratingKey } from "../model/card-view";
import { GoalRow } from "./GoalRow";
import { SeekPill } from "./SeekPill";
import { SportBadge } from "./SportBadge";

type CardInfoProps = {
  readonly card: DeckCard;
  /** card: at most two badges plus "Stark in"; hero: all badges, the texts follow below. */
  readonly mode: "card" | "hero";
};

/** Text block on the photo scrim: "Sucht" pill, name, gym, sports, goals, "Stark in". */
export function CardInfo({ card, mode }: CardInfoProps) {
  const limit = mode === "card" ? CARD_BADGE_LIMIT : undefined;
  return (
    <View style={styles.block}>
      <SeekPill focus={card.seekingFocus} />
      <Text style={styles.name} numberOfLines={1} accessibilityRole="header">
        {card.displayName}
      </Text>
      <View style={styles.gym}>
        <Ionicons
          name="location-outline"
          size={16}
          color={color.onPhoto.textSoft}
        />
        <Text style={styles.gymText}>{card.gymName}</Text>
      </View>
      <View style={styles.badges}>
        {badgeRatings(card.ratings, limit).map((rating) => (
          <SportBadge key={ratingKey(rating)} rating={rating} />
        ))}
      </View>
      <GoalRow goals={card.goals} />
      {mode === "card" && <StrongLine text={card.strengthText} />}
    </View>
  );
}

function StrongLine({ text }: { readonly text: string | null }) {
  const { t } = useTranslation();
  if (text === null) return null;
  return (
    <Text style={styles.strong} numberOfLines={2}>
      <Text style={styles.strongLabel}>{t("swipe.strongLabel")} </Text>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  block: { gap: space[2] },
  name: {
    color: color.onPhoto.text,
    fontSize: fontSize.cardName,
    fontWeight: fontWeight.heavy,
    lineHeight: fontSize.cardName * 1.05,
    letterSpacing: -0.36,
  },
  gym: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[1],
    marginTop: -space[1],
  },
  gymText: { color: color.onPhoto.textSoft, fontSize: fontSize.gymLine },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  strong: {
    color: color.onPhoto.text,
    fontSize: fontSize.gymLine,
    lineHeight: fontSize.gymLine * 1.4,
  },
  strongLabel: { color: color.accent.default, fontWeight: fontWeight.bold },
});
