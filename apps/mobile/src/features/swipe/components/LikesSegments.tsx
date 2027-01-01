import { Pressable, StyleSheet, Text, View } from "react-native";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";

export type Segment<Id extends string> = {
  readonly id: Id;
  readonly label: string;
};

type LikesSegmentsProps<Id extends string> = {
  readonly segments: readonly Segment<Id>[];
  readonly selected: Id;
  readonly onSelect: (id: Id) => void;
};

/** Two or more tabs inside a screen; the selected one is filled. */
export function LikesSegments<Id extends string>({
  segments,
  selected,
  onSelect,
}: LikesSegmentsProps<Id>) {
  return (
    <View style={styles.row}>
      {segments.map((segment) => {
        const active = segment.id === selected;
        return (
          <Pressable
            key={segment.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(segment.id)}
            style={[styles.segment, active && styles.active]}
          >
            <Text style={[styles.label, active && styles.activeLabel]}>
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    padding: space[1],
    borderRadius: radius.pill,
    backgroundColor: color.surface.raised,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    paddingVertical: space[2],
    borderRadius: radius.pill,
  },
  active: { backgroundColor: color.accent.default },
  label: {
    color: color.text.secondary,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
  },
  activeLabel: { color: color.text.onAccent },
});
