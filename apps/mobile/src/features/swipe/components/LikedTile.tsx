import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { sportDisplay } from "@/features/level-form";
import { CoverPhoto } from "@/features/profile";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import { LevelBars, PhotoScrim } from "@/shared/ui";
import type { DeckCard } from "../api/swipe.api";

type LikedTileProps = {
  readonly person: DeckCard;
  readonly onOpen: () => void;
  /** Status and buttons below the photo; their texts would not fit on it. */
  readonly footer: ReactNode;
};

const TILE_ASPECT = 3 / 4.3;

/** Tile of the "Anfragen" grid: photo with name and first sport on the scrim, footer below. */
export function LikedTile({ person, onOpen, footer }: LikedTileProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.tile}>
      <View style={styles.photo}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("swipe.openProfileOf", {
            name: person.displayName,
          })}
          onPress={onOpen}
          style={StyleSheet.absoluteFill}
        >
          <CoverPhoto name={person.displayName} photo={person.photo} />
        </Pressable>
        <PhotoScrim variant="tile">
          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {person.displayName}
            </Text>
            <FirstSport person={person} />
          </View>
        </PhotoScrim>
      </View>
      {footer}
    </View>
  );
}

function FirstSport({ person }: { readonly person: DeckCard }) {
  const [first] = person.ratings;
  if (first === undefined) return null;
  const sport = sportDisplay(first.sportId, first.disciplineId);
  return (
    <View style={styles.sport}>
      <Text style={styles.sportText} numberOfLines={1}>
        {`${sport.emoji} ${sport.shortName}`}
      </Text>
      <LevelBars level={first.level} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { gap: space[2] },
  photo: {
    width: "100%",
    aspectRatio: TILE_ASPECT,
    overflow: "hidden",
    borderRadius: radius.tile,
    backgroundColor: color.surface.default,
  },
  info: { gap: space[1], paddingHorizontal: space[2], paddingBottom: space[2] },
  name: {
    color: color.onPhoto.text,
    fontSize: fontSize.title3,
    fontWeight: fontWeight.heavy,
  },
  sport: { flexDirection: "row", alignItems: "center", gap: 6 },
  sportText: {
    flexShrink: 1,
    color: color.onPhoto.text,
    fontSize: fontSize.label,
    fontWeight: fontWeight.semibold,
  },
});
