import DateTimePicker from "@react-native-community/datetimepicker";
import type { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { color, fontSize, radius, size, space } from "@/shared/theme";
import { Button } from "@/shared/ui";
import {
  earliestBirthDate,
  formatGermanDate,
  latestAdultBirthDate,
} from "../model/birth-date";

type BirthDateFieldProps = {
  readonly value: Date | undefined;
  readonly onChange: (date: Date) => void;
  readonly error: string | undefined;
};

type BirthDatePickerProps = {
  readonly value: Date | undefined;
  readonly onChange: (date: Date) => void;
  readonly onClose: () => void;
};

function BirthDatePicker({ value, onChange, onClose }: BirthDatePickerProps) {
  const { t } = useTranslation();
  const isIos = Platform.OS === "ios";
  const latest = latestAdultBirthDate(new Date());

  const handleChange = (event: DateTimePickerEvent, date?: Date) => {
    // Android shows a dialog and reports once; iOS keeps the spinner open.
    if (!isIos) onClose();
    if (event.type === "set" && date !== undefined) onChange(date);
  };

  return (
    <>
      <DateTimePicker
        value={value ?? latest}
        mode="date"
        display={isIos ? "spinner" : "default"}
        minimumDate={earliestBirthDate()}
        maximumDate={latest}
        locale="de-DE"
        themeVariant="dark"
        textColor={color.text.primary}
        onChange={handleChange}
      />
      {isIos && (
        <Button
          label={t("account.signUp.birthDateDone")}
          variant="secondary"
          onPress={onClose}
        />
      )}
    </>
  );
}

/**
 * Birth date through the native date picker. It opens on the latest adult date
 * and offers nothing younger, so 18+ is the easy choice.
 */
export function BirthDateField({
  value,
  onChange,
  error,
}: BirthDateFieldProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{t("account.signUp.birthDate")}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("account.signUp.birthDate")}
        onPress={() => setOpen(true)}
        style={[styles.input, error !== undefined && styles.inputError]}
      >
        <Text style={value === undefined ? styles.placeholder : styles.value}>
          {value === undefined
            ? t("account.signUp.birthDatePlaceholder")
            : formatGermanDate(value)}
        </Text>
      </Pressable>
      {open && (
        <BirthDatePicker
          value={value}
          onChange={onChange}
          onClose={() => setOpen(false)}
        />
      )}
      {error === undefined ? (
        <Text style={styles.hint}>{t("account.signUp.birthDateHint")}</Text>
      ) : (
        <Text style={styles.error}>{error}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space[1] },
  label: { color: color.text.primary, fontSize: fontSize.body },
  input: {
    minHeight: size.touch.min,
    justifyContent: "center",
    paddingHorizontal: space[3],
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: color.border.control,
    backgroundColor: color.surface.default,
  },
  inputError: { borderWidth: 2, borderColor: color.status.error },
  value: { color: color.text.primary, fontSize: fontSize.body },
  placeholder: { color: color.text.secondary, fontSize: fontSize.body },
  hint: { color: color.text.secondary, fontSize: fontSize.caption },
  error: { color: color.status.error, fontSize: fontSize.caption },
});
