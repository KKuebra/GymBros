import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { levelKey, sportDisplay } from "@/features/level-form";
import { GOAL_ICONS } from "@/features/training-goals";
import type { ProfileDetails, SportLevel, TrainingGoal } from "@/shared/api";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import { LevelBars } from "@/shared/ui";
import { ratingKey } from "../model/card-view";
import { ProfileSection, Quote } from "./ProfileSection";

/** "Sucht Partner für": tags with the full sport names, then the own words. */
export function SeekingSection({
  details,
}: {
  readonly details: ProfileDetails;
}) {
  const { t } = useTranslation();
  const { seekingFocus, seekingText } = details;
  if (seekingFocus.length === 0 && seekingText === null) return null;
  return (
    <ProfileSection title={t("swipe.detail.seeking")} icon="locate-outline">
      <View style={styles.tags}>
        {seekingFocus.map((focus) => {
          const sport = sportDisplay(focus.sportId, focus.disciplineId);
          return (
            <Text key={ratingKey({ ...focus, level: null })} style={styles.tag}>
              {`${sport.emoji} ${sport.fullName}`}
            </Text>
          );
        })}
      </View>
      {seekingText !== null && <Quote>{`„${seekingText}“`}</Quote>}
    </ProfileSection>
  );
}

export function StrengthSection({ text }: { readonly text: string | null }) {
  const { t } = useTranslation();
  if (text === null) return null;
  return (
    <ProfileSection title={t("swipe.detail.strength")} icon="star-outline">
      <Quote>{text}</Quote>
    </ProfileSection>
  );
}

/** Goals as a three-column grid of icon tiles. */
export function GoalSection({
  goals,
}: {
  readonly goals: readonly TrainingGoal[];
}) {
  const { t } = useTranslation();
  if (goals.length === 0) return null;
  return (
    <ProfileSection title={t("swipe.detail.goals")}>
      <View style={styles.goalGrid}>
        {goals.map((goal) => (
          <View key={goal} style={styles.goalTile}>
            <Ionicons
              name={GOAL_ICONS[goal]}
              size={24}
              color={color.accent.default}
            />
            <Text style={styles.goalWord}>{t(`goals.label.${goal}`)}</Text>
          </View>
        ))}
      </View>
    </ProfileSection>
  );
}

/** Every sport with its full level name and the three-segment meter. */
export function LevelSection({
  ratings,
}: {
  readonly ratings: readonly SportLevel[];
}) {
  const { t } = useTranslation();
  if (ratings.length === 0) return null;
  return (
    <ProfileSection title={t("swipe.detail.levels")}>
      {ratings.map((rating) => (
        <LevelRow key={ratingKey(rating)} rating={rating} />
      ))}
    </ProfileSection>
  );
}

function LevelRow({ rating }: { readonly rating: SportLevel }) {
  const { t } = useTranslation();
  const sport = sportDisplay(rating.sportId, rating.disciplineId);
  return (
    <View style={styles.levelRow} accessible>
      <View style={styles.emojiTile}>
        <Text style={styles.emoji}>{sport.emoji}</Text>
      </View>
      <View style={styles.levelTexts}>
        <Text style={styles.sportName}>{sport.fullName}</Text>
        <Text style={styles.levelName}>
          {t(levelKey(rating.level, "full"))}
        </Text>
      </View>
      <LevelBars level={rating.level} kind="meter" tone="panel" />
    </View>
  );
}

const TILE = 40;
const GOAL_COLUMNS = 3;

const styles = StyleSheet.create({
  tags: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  tag: {
    overflow: "hidden",
    paddingVertical: 7,
    paddingHorizontal: space[3],
    borderRadius: radius.pill,
    backgroundColor: color.surface.raised,
    color: color.text.primary,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
  },
  goalGrid: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  goalTile: {
    flexBasis: `${Math.floor(100 / GOAL_COLUMNS) - 3}%`,
    flexGrow: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: space[3],
    paddingHorizontal: 6,
    borderRadius: radius.m,
    backgroundColor: color.surface.default,
  },
  goalWord: {
    color: color.text.primary,
    fontSize: fontSize.label,
    fontWeight: fontWeight.semibold,
    textAlign: "center",
  },
  levelRow: { flexDirection: "row", alignItems: "center", gap: space[3] },
  emojiTile: {
    width: TILE,
    height: TILE,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.m,
    backgroundColor: color.surface.raised,
  },
  emoji: { fontSize: fontSize.title3 },
  levelTexts: { flex: 1 },
  sportName: {
    color: color.text.primary,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
  levelName: { color: color.text.secondary, fontSize: fontSize.label },
});
