import { StyleSheet, View } from "react-native";
import { color } from "@/shared/theme";

type LevelBarsProps = {
  /** 1–3, or `null` for an open level (dashed outlines). */
  readonly level: 1 | 2 | 3 | null;
  /** bars = 4-wide rising bars (badges, chips, tiles); meter = 22 × 8 segments (profile). */
  readonly kind?: "bars" | "meter";
  /** Unfilled colour: translucent white on photos, the divider colour on panels. */
  readonly tone?: "photo" | "panel";
};

const SEGMENTS = [1, 2, 3] as const;
const BAR_HEIGHTS = [6, 10, 14] as const;

/** Three-step level indicator; decorative, the level word next to it carries the meaning. */
export function LevelBars({
  level,
  kind = "bars",
  tone = "photo",
}: LevelBarsProps) {
  const off = tone === "photo" ? color.level.off : color.border.decorative;
  return (
    <View
      style={kind === "bars" ? styles.bars : styles.meter}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {SEGMENTS.map((step, index) => {
        const shape =
          kind === "bars"
            ? [styles.bar, { height: BAR_HEIGHTS[index] }]
            : styles.segment;
        if (level === null)
          return <View key={step} style={[shape, styles.open]} />;
        const filled = step <= level;
        return (
          <View
            key={step}
            style={[
              shape,
              { backgroundColor: filled ? color.accent.default : off },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 2 },
  bar: { width: 4, borderRadius: 1 },
  meter: { flexDirection: "row", gap: 3 },
  segment: { width: 22, height: 8, borderRadius: 4 },
  open: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: color.border.control,
  },
});
