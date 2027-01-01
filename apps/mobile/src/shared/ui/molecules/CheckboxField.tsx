import { Pressable, StyleSheet, Text, View } from "react-native";
import { color, fontSize, radius, size, space } from "@/shared/theme";
import { splitCheckboxLabel } from "./checkbox-label";
import type { CheckboxLinks } from "./checkbox-label";

type CheckboxFieldProps = {
  /** May contain placeholders such as "{terms}" that `links` turns into link texts. */
  readonly label: string;
  readonly description?: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  /** Inline links of the label; pressing one does not toggle the box. */
  readonly links?: CheckboxLinks;
};

export function CheckboxField({
  label,
  description,
  checked,
  onChange,
  links,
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
        <Text style={styles.label}>
          {links === undefined ? (
            label
          ) : (
            <LinkedLabel label={label} links={links} />
          )}
        </Text>
        {description !== undefined && (
          <Text style={styles.description}>{description}</Text>
        )}
      </View>
    </Pressable>
  );
}

type LinkedLabelProps = {
  readonly label: string;
  readonly links: CheckboxLinks;
};

/** Label text with nested pressable link texts (rendered inside one Text). */
function LinkedLabel({ label, links }: LinkedLabelProps) {
  return splitCheckboxLabel(label, links).map((segment, index) =>
    segment.kind === "text" ? (
      segment.text
    ) : (
      <Text
        key={`${segment.key}-${index}`}
        accessibilityRole="link"
        onPress={segment.link.onPress}
        style={styles.link}
      >
        {segment.link.text}
      </Text>
    ),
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
  link: { textDecorationLine: "underline" },
  description: { color: color.text.secondary, fontSize: fontSize.caption },
});
