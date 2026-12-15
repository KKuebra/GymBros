import { Pressable, StyleSheet, Text, View } from "react-native";
import { OptionChip } from "../atoms/OptionChip";
import {
  color,
  fontSize,
  fontWeight,
  radius,
  size,
  space,
} from "@/shared/theme";

export type ChoiceOption<T extends string> = {
  readonly value: T;
  readonly label: string;
  readonly description?: string;
};

type ChoiceGroupProps<T extends string> = {
  readonly title?: string;
  readonly options: readonly ChoiceOption<T>[];
  readonly selected: T | undefined;
  readonly onSelect: (value: T) => void;
  /** list = one row per option (forms); chips = wrapping pills (filter sheet). */
  readonly layout?: "list" | "chips";
};

/** Single choice; the selected option shows a check mark and a thick border, not only colour. */
export function ChoiceGroup<T extends string>(props: ChoiceGroupProps<T>) {
  return props.layout === "chips" ? (
    <ChipChoices {...props} />
  ) : (
    <ListChoices {...props} />
  );
}

/** Chips: the description of the selected option is shown under the row. */
function ChipChoices<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: ChoiceGroupProps<T>) {
  const description = options.find(
    (option) => option.value === selected,
  )?.description;
  return (
    <View accessibilityRole="radiogroup" style={styles.group}>
      {title !== undefined && <Text style={styles.title}>{title}</Text>}
      <View style={styles.chips}>
        {options.map((option) => (
          <OptionChip
            key={option.value}
            label={option.label}
            role="radio"
            selected={option.value === selected}
            onPress={() => onSelect(option.value)}
          />
        ))}
      </View>
      {description !== undefined && (
        <Text style={styles.description}>{description}</Text>
      )}
    </View>
  );
}

function ListChoices<T extends string>({
  title,
  options,
  selected,
  onSelect,
}: ChoiceGroupProps<T>) {
  return (
    <View accessibilityRole="radiogroup" style={styles.group}>
      {title !== undefined && <Text style={styles.title}>{title}</Text>}
      {options.map((option) => {
        const isSelected = option.value === selected;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(option.value)}
            style={[styles.option, isSelected && styles.selected]}
          >
            <Text style={styles.mark}>{isSelected ? "✓" : "○"}</Text>
            <View style={styles.texts}>
              <Text style={styles.label}>{option.label}</Text>
              {option.description !== undefined && (
                <Text style={styles.description}>{option.description}</Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space[2] },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  title: {
    color: color.text.primary,
    fontSize: fontSize.title3,
    fontWeight: fontWeight.semibold,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    minHeight: size.touch.min,
    padding: space[3],
    borderRadius: radius.m,
    borderWidth: 1,
    borderColor: color.border.control,
    backgroundColor: color.surface.default,
  },
  selected: { borderWidth: 3, borderColor: color.accent.default },
  mark: {
    color: color.accent.default,
    fontSize: fontSize.title3,
    width: space[5],
  },
  texts: { flex: 1, gap: space[1] },
  label: {
    color: color.text.primary,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
  description: { color: color.text.secondary, fontSize: fontSize.caption },
});
