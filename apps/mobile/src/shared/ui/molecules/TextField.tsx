import { useReducer } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { countCodePoints, limitInsertion } from "@/shared/lib";
import { color, fontSize, radius, size, space } from "@/shared/theme";

type OptionalMarker =
  | { readonly optional?: false; readonly optionalLabel?: never }
  /** Appends `optionalLabel` (e.g. "(optional)") to the label. */
  | { readonly optional: true; readonly optionalLabel: string };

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
  /**
   * Counter text under the input from the number of Unicode code points.
   * With a counter, `maxLength` counts code points (an emoji counts as 1).
   */
  readonly counterText?: (count: number) => string;
} & OptionalMarker;

export function TextField({
  label,
  hint,
  error,
  counterText,
  optional,
  optionalLabel,
  ...inputProps
}: TextFieldProps) {
  const limited = useCodePointLimit(inputProps, counterText !== undefined);
  return (
    <View style={styles.field}>
      <FieldLabel
        label={label}
        marker={optional === true ? optionalLabel : undefined}
      />
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.text.secondary}
        style={[
          styles.input,
          inputProps.multiline === true && styles.multiline,
          error !== undefined && styles.inputError,
        ]}
        {...inputProps}
        {...limited}
      />
      <FieldFooter
        hint={hint}
        error={error}
        counter={counterText?.(countCodePoints(inputProps.value ?? ""))}
      />
    </View>
  );
}

type FieldLabelProps = {
  readonly label: string;
  readonly marker: string | undefined;
};

function FieldLabel({ label, marker }: FieldLabelProps) {
  return (
    <Text style={styles.label}>
      {label}
      {marker !== undefined && (
        <Text style={styles.optional}>{` ${marker}`}</Text>
      )}
    </Text>
  );
}

type FieldFooterProps = {
  readonly hint: string | undefined;
  readonly error: string | undefined;
  readonly counter: string | undefined;
};

function FieldFooter({ hint, error, counter }: FieldFooterProps) {
  return (
    <>
      {hint !== undefined && error === undefined && (
        <Text style={styles.hint}>{hint}</Text>
      )}
      {error !== undefined && <Text style={styles.error}>{error}</Text>}
      {counter !== undefined && <Text style={styles.hint}>{counter}</Text>}
    </>
  );
}

type LimitedProps = Pick<TextInputProps, "onChangeText" | "maxLength">;
type LimitInput = LimitedProps & Pick<TextInputProps, "value">;

/**
 * With a counter, the native `maxLength` (UTF-16 units) is replaced by a code point
 * limit in `onChangeText`, which cuts the inserted part and keeps the existing text.
 * When a change is cut, the field re-renders so the controlled input drops the
 * extra characters even if the value did not change.
 */
function useCodePointLimit(
  { value, onChangeText, maxLength }: LimitInput,
  enabled: boolean,
): LimitedProps {
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  if (!enabled || maxLength === undefined) return { onChangeText, maxLength };
  return {
    maxLength: undefined,
    onChangeText: (text) => {
      const kept = limitInsertion(value ?? "", text, maxLength);
      onChangeText?.(kept);
      if (kept !== text) rerender();
    },
  };
}

const LINE_HEIGHT = fontSize.body * 1.5;
const MULTILINE_LINES = 4;

const styles = StyleSheet.create({
  field: { gap: space[1] },
  label: { color: color.text.primary, fontSize: fontSize.body },
  optional: { color: color.text.secondary },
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
  multiline: {
    minHeight: LINE_HEIGHT * MULTILINE_LINES + space[3] * 2,
    paddingVertical: space[3],
    lineHeight: LINE_HEIGHT,
    textAlignVertical: "top",
  },
  inputError: { borderWidth: 2, borderColor: color.status.error },
  hint: { color: color.text.secondary, fontSize: fontSize.caption },
  error: { color: color.status.error, fontSize: fontSize.caption },
});
