import { StyleSheet, Text } from "react-native";
import { color, fontSize, fontWeight, space } from "@/shared/theme";

type CountLineProps = { readonly count: string; readonly rest: string };

/** Subline under the "Geliked" title; the count stands out in yellow. */
export function CountLine({ count, rest }: CountLineProps) {
  return (
    <Text style={styles.line}>
      <Text style={styles.count}>{count}</Text>
      {rest}
    </Text>
  );
}

const styles = StyleSheet.create({
  line: {
    color: color.text.secondary,
    fontSize: fontSize.gymLine,
    paddingHorizontal: space[1],
    paddingBottom: space[1],
  },
  count: { color: color.accent.default, fontWeight: fontWeight.bold },
});
