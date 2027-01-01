import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import type { IconName } from "@/shared/ui";

type ProfileSectionProps = {
  readonly title: string;
  readonly icon?: IconName;
  readonly children: ReactNode;
};

/** One section of the profile detail with a yellow label (styleguide §12.1). */
export function ProfileSection({ title, icon, children }: ProfileSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        {icon !== undefined && (
          <Ionicons name={icon} size={16} color={color.accent.default} />
        )}
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

/** Free text of a person, shown as a quote. */
export function Quote({ children }: { readonly children: string }) {
  return <Text style={styles.quote}>{children}</Text>;
}

const styles = StyleSheet.create({
  section: { gap: space[3] },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: {
    color: color.accent.default,
    fontSize: fontSize.label,
    fontWeight: fontWeight.bold,
    letterSpacing: 0.78,
  },
  quote: {
    color: color.text.primary,
    fontSize: fontSize.quote,
    lineHeight: fontSize.quote * 1.45,
  },
});
