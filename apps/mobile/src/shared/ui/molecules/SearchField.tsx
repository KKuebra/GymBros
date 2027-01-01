import { Ionicons } from "@expo/vector-icons";
import { useRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputInstance } from "react-native";
import { color, fontSize, radius, size, space } from "@/shared/theme";

type SearchFieldProps = {
  /** Visible label above the input. */
  readonly label: string;
  readonly value: string;
  readonly onChangeText: (text: string) => void;
  /** Accessible name of the clear button (e.g. "Suche leeren"). */
  readonly clearLabel: string;
  readonly placeholder?: string;
  readonly editable?: boolean;
  readonly maxLength?: number;
};

const ICON_SIZE = 20;

/** Search input with a leading search icon and a clear button while it has text. */
export function SearchField({
  label,
  value,
  onChangeText,
  clearLabel,
  placeholder,
  editable = true,
  maxLength,
}: SearchFieldProps) {
  const inputRef = useRef<TextInputInstance>(null);
  const clear = () => {
    onChangeText("");
    inputRef.current?.focus();
  };
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, !editable && styles.disabled]}>
        <Ionicons name="search" size={ICON_SIZE} color={color.text.secondary} />
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          accessibilityState={{ disabled: !editable }}
          autoCorrect={false}
          editable={editable}
          maxLength={maxLength}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={color.text.secondary}
          returnKeyType="search"
          style={styles.input}
          value={value}
        />
        {value !== "" && editable && (
          <ClearButton label={clearLabel} onPress={clear} />
        )}
      </View>
    </View>
  );
}

type ClearButtonProps = { readonly label: string; readonly onPress: () => void };

function ClearButton({ label, onPress }: ClearButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.clear}
    >
      <Ionicons name="close-circle" size={ICON_SIZE} color={color.text.secondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[1] },
  label: { color: color.text.primary, fontSize: fontSize.body },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[2],
    minHeight: size.touch.min,
    paddingLeft: space[3],
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: color.border.control,
    backgroundColor: color.surface.default,
  },
  disabled: { opacity: 0.5 },
  input: {
    flex: 1,
    minHeight: size.touch.min,
    color: color.text.primary,
    fontSize: fontSize.body,
  },
  clear: {
    minWidth: size.touch.min,
    minHeight: size.touch.min,
    alignItems: "center",
    justifyContent: "center",
  },
});
