import { StyleSheet, View } from "react-native";
import { space } from "@/shared/theme";
import type { DeckCard } from "../api/swipe.api";
import {
  GoalSection,
  LevelSection,
  SeekingSection,
  StrengthSection,
} from "./ProfileSections";

/** Every profile section below the photo: seeking, strengths, goals, all sports with levels. */
export function ProfileBody({ card }: { readonly card: DeckCard }) {
  return (
    <View style={styles.body}>
      <SeekingSection details={card} />
      <StrengthSection text={card.strengthText} />
      <GoalSection goals={card.goals} />
      <LevelSection ratings={card.ratings} />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[5], padding: space[4] },
});
