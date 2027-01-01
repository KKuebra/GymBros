import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { SPORTS } from "@/shared/api";
import type { SeekingFocus, Sport } from "@/shared/api";
import { space } from "@/shared/theme";
import { CheckboxField } from "@/shared/ui";
import { isFocusSelected, toggleFocus } from "../model/profile-details";

type SeekingFocusPickerProps = {
  readonly selected: readonly SeekingFocus[];
  readonly onChange: (next: readonly SeekingFocus[]) => void;
};

function SportOption({
  sport,
  selected,
  onChange,
}: SeekingFocusPickerProps & { readonly sport: Sport }) {
  const { t } = useTranslation();
  const allOfSport: SeekingFocus = { sportId: sport.id, disciplineId: null };
  const label =
    sport.disciplines === undefined
      ? sport.label
      : t("profile.texts.allDisciplines", { sport: sport.label });
  return (
    <View>
      <CheckboxField
        label={label}
        checked={isFocusSelected(selected, allOfSport)}
        onChange={() => onChange(toggleFocus(selected, allOfSport))}
      />
      {sport.disciplines?.map((discipline) => {
        const entry: SeekingFocus = {
          sportId: sport.id,
          disciplineId: discipline.id,
        };
        return (
          <View key={discipline.id} style={styles.discipline}>
            <CheckboxField
              label={discipline.label}
              checked={isFocusSelected(selected, entry)}
              onChange={() => onChange(toggleFocus(selected, entry))}
            />
          </View>
        );
      })}
    </View>
  );
}

/** Multi-select of the questionnaire's sports and disciplines. */
export function SeekingFocusPicker(props: SeekingFocusPickerProps) {
  return (
    <View>
      {SPORTS.map((sport) => (
        <SportOption key={sport.id} sport={sport} {...props} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  discipline: { paddingLeft: space[5] },
});
