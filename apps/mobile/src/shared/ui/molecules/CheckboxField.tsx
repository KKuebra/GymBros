import { Pressable, StyleSheet, Text, View } from "react-native";
import { color, fontSize, radius, size, space } from "@/shared/theme";

type CheckboxFieldProps = {
  readonly label: string;
  readonly description?: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
};

export function CheckboxField({
  label,
  description,
  checked,
  onChange,
}: CheckboxFieldProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.row}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        <Text style={styles.check}>{checked ? "✓" : ""}</Text>
      </View>
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        {description !== undefined && (
          <Text style={styles.description}>{description}</Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: space[3],
    minHeight: size.touch.min,
    alignItems: "center",
  },
  box: {
    width: space[5],
    height: space[5],
    borderRadius: radius.s / 2,
    borderWidth: 2,
    borderColor: color.border.control,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    backgroundColor: color.accent.default,
    borderColor: color.accent.default,
  },
  check: { color: color.text.onAccent, fontWeight: "800" },
  texts: { flex: 1, gap: space[1] },
  label: { color: color.text.primary, fontSize: fontSize.body },
  description: { color: color.text.secondary, fontSize: fontSize.caption },
});
