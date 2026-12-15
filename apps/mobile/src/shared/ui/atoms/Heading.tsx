import { StyleSheet, Text } from "react-native";
import { color, fontSize, fontWeight } from "@/shared/theme";

type HeadingProps = { readonly children: string; readonly level?: 1 | 2 };

/** Screen title (level 1, heavy italic like the wordmark) or section title (level 2). */
export function Heading({ children, level = 1 }: HeadingProps) {
  return (
    <Text
      accessibilityRole="header"
      style={level === 1 ? styles.title : styles.section}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  title: {
    color: color.text.primary,
    fontSize: fontSize.screenTitle,
    fontWeight: fontWeight.heavy,
    fontStyle: "italic",
  },
  section: {
    color: color.text.primary,
    fontSize: fontSize.title3,
    fontWeight: fontWeight.semibold,
  },
});
