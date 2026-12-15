import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  color,
  fontSize,
  fontWeight,
  radius,
  size,
  space,
} from "@/shared/theme";

export type SelectOption<T extends string> = {
  readonly value: T;
  readonly label: string;
};

type SelectFieldProps<T extends string> = {
  readonly label: string;
  readonly placeholder: string;
  readonly cancelLabel: string;
  readonly options: readonly SelectOption<T>[];
  readonly selected: T | undefined;
  readonly onSelect: (value: T) => void;
};

/** Dropdown built from React Native primitives: a field that opens a sheet with the options. */
export function SelectField<T extends string>({
  label,
  placeholder,
  cancelLabel,
  options,
  selected,
  onSelect,
}: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === selected);
  const shown = current?.label ?? placeholder;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: shown }}
        onPress={() => setOpen(true)}
        style={styles.control}
      >
        <Text style={current ? styles.value : styles.placeholder}>{shown}</Text>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      <OptionSheet
        visible={open}
        title={label}
        cancelLabel={cancelLabel}
        options={options}
        selected={selected}
        onChoose={(value) => {
          setOpen(false);
          onSelect(value);
        }}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

type OptionSheetProps<T extends string> = {
  readonly visible: boolean;
  readonly title: string;
  readonly cancelLabel: string;
  readonly options: readonly SelectOption<T>[];
  readonly selected: T | undefined;
  readonly onChoose: (value: T) => void;
  readonly onClose: () => void;
};

function OptionSheet<T extends string>({
  visible,
  title,
  cancelLabel,
  options,
  selected,
  onChoose,
  onClose,
}: OptionSheetProps<T>) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>{title}</Text>
          <ScrollView>
            {options.map((option) => (
              <OptionRow
                key={option.value}
                option={option}
                isSelected={option.value === selected}
                onChoose={onChoose}
              />
            ))}
          </ScrollView>
          <CancelButton label={cancelLabel} onPress={onClose} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

type OptionRowProps<T extends string> = {
  readonly option: SelectOption<T>;
  readonly isSelected: boolean;
  readonly onChoose: (value: T) => void;
};

function OptionRow<T extends string>({
  option,
  isSelected,
  onChoose,
}: OptionRowProps<T>) {
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityState={{ selected: isSelected }}
      onPress={() => onChoose(option.value)}
      style={[styles.option, isSelected && styles.optionSelected]}
    >
      <Text style={styles.optionMark}>{isSelected ? "✓" : ""}</Text>
      <Text style={styles.optionLabel}>{option.label}</Text>
    </Pressable>
  );
}

function CancelButton({
  label,
  onPress,
}: {
  readonly label: string;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.cancel}
    >
      <Text style={styles.cancelLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[1] },
  label: {
    color: color.text.primary,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
  control: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    minHeight: size.touch.min,
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: color.border.control,
    backgroundColor: color.surface.default,
  },
  value: { flex: 1, color: color.text.primary, fontSize: fontSize.body },
  placeholder: {
    flex: 1,
    color: color.text.secondary,
    fontSize: fontSize.body,
  },
  chevron: { color: color.text.secondary, fontSize: fontSize.body },
  backdrop: { flex: 1, backgroundColor: color.bg.default },
  sheet: { flex: 1, padding: space[4], gap: space[2] },
  sheetTitle: {
    color: color.text.primary,
    fontSize: fontSize.title3,
    fontWeight: fontWeight.semibold,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    minHeight: size.touch.min,
    paddingVertical: space[2],
    paddingHorizontal: space[2],
    borderRadius: radius.s,
  },
  optionSelected: { borderWidth: 2, borderColor: color.accent.default },
  optionMark: { width: space[4], color: color.accent.default },
  optionLabel: { flex: 1, color: color.text.primary, fontSize: fontSize.body },
  cancel: {
    minHeight: size.touch.min,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelLabel: {
    color: color.accent.default,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
});
