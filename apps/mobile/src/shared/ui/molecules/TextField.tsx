import { StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { color, fontSize, radius, size, space } from "@/shared/theme";

type TextFieldProps = Pick<
  TextInputProps,
  | "value"
  | "onChangeText"
  | "keyboardType"
  | "autoCapitalize"
  | "autoComplete"
  | "textContentType"
  | "secureTextEntry"
  | "maxLength"
  | "multiline"
  | "placeholder"
> & {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
};

export function TextField({
  label,
  hint,
  error,
  ...inputProps
}: TextFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.text.secondary}
        style={[styles.input, error !== undefined && styles.inputError]}
        {...inputProps}
      />
      {hint !== undefined && error === undefined && (
        <Text style={styles.hint}>{hint}</Text>
      )}
      {error !== undefined && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[1] },
  label: { color: color.text.primary, fontSize: fontSize.body },
  input: {
    minHeight: size.touch.min,
    paddingHorizontal: space[3],
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: color.border.control,
    backgroundColor: color.surface.default,
    color: color.text.primary,
    fontSize: fontSize.body,
  },
  inputError: { borderWidth: 2, borderColor: color.status.error },
  hint: { color: color.text.secondary, fontSize: fontSize.caption },
  error: { color: color.status.error, fontSize: fontSize.caption },
});
