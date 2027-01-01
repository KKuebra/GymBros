import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { sportDisplay } from "@/features/level-form";
import { SPORTS, TRAINING_LEVELS } from "@/shared/api";
import type { Sport, TrainingLevel } from "@/shared/api";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import { BodyText, ChoiceGroup, OptionChip } from "@/shared/ui";
import type { ChoiceOption } from "@/shared/ui";
import {
  clearSports,
  toggleDiscipline,
  toggleSport,
} from "../model/filter-form";
import type { FilterForm, LevelMode } from "../model/filter-form";

/** ChoiceGroup works on strings; levels travel as "1" | "2" | "3" inside the screen. */
type LevelChoice = `${TrainingLevel}`;

type SportFilterFieldsProps = {
  readonly form: FilterForm;
  readonly onChange: (next: FilterForm) => void;
};

function toLevel(choice: LevelChoice): TrainingLevel {
  return TRAINING_LEVELS.find((level) => `${level}` === choice) ?? 1;
}

function LevelRangeFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  const levels: ChoiceOption<LevelChoice>[] = TRAINING_LEVELS.map((level) => ({
    value: `${level}`,
    label: t(`levels.level.${level}`),
  }));
  return (
    <>
      <ChoiceGroup<LevelChoice>
        layout="chips"
        title={t("swipe.filter.levelFrom")}
        options={levels}
        selected={`${form.levelFrom}`}
        onSelect={(choice) => onChange({ ...form, levelFrom: toLevel(choice) })}
      />
      <ChoiceGroup<LevelChoice>
        layout="chips"
        title={t("swipe.filter.levelTo")}
        options={levels}
        selected={`${form.levelTo}`}
        onSelect={(choice) => onChange({ ...form, levelTo: toLevel(choice) })}
      />
    </>
  );
}

function LevelFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  const modes: ChoiceOption<LevelMode>[] = [
    { value: "any", label: t("swipe.filter.levelAny") },
    {
      value: "range",
      label: t("swipe.filter.levelLimit"),
      description: t("swipe.filter.levelLimitHint"),
    },
  ];
  return (
    <>
      <BodyText tone="secondary">{t("swipe.filter.levelHint")}</BodyText>
      <ChoiceGroup<LevelMode>
        layout="chips"
        title={t("swipe.filter.level")}
        options={modes}
        selected={form.levelMode}
        onSelect={(levelMode) => onChange({ ...form, levelMode })}
      />
      {form.levelMode === "range" && (
        <LevelRangeFields form={form} onChange={onChange} />
      )}
    </>
  );
}

function SportDisciplines({
  sport,
  form,
  onChange,
}: SportFilterFieldsProps & { readonly sport: Sport }) {
  const look = sportDisplay(sport.id, null);
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{look.shortName}</Text>
      <View style={styles.chips}>
        {(sport.disciplines ?? []).map(({ id }) => {
          const discipline = sportDisplay(sport.id, id);
          return (
            <OptionChip
              key={id}
              label={`${discipline.emoji} ${discipline.shortName}`}
              role="checkbox"
              selected={form.disciplineIds.includes(id)}
              onPress={() => onChange(toggleDiscipline(form, id))}
            />
          );
        })}
      </View>
    </View>
  );
}

/** One discipline group per chosen sport that has disciplines; none chosen = the whole sport. */
function DisciplineFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  const withDisciplines = SPORTS.filter(
    (sport) =>
      form.sportIds.includes(sport.id) && sport.disciplines !== undefined,
  );
  if (withDisciplines.length === 0) return null;
  return (
    <View style={styles.group}>
      <Text style={styles.title}>{t("swipe.filter.discipline")}</Text>
      <BodyText tone="secondary">{t("swipe.filter.disciplineHint")}</BodyText>
      {withDisciplines.map((sport) => (
        <SportDisciplines
          key={sport.id}
          sport={sport}
          form={form}
          onChange={onChange}
        />
      ))}
    </View>
  );
}

/** Sports as multi-select chips ("Alle" = none chosen), their disciplines and an optional level range. */
export function SportFilterFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <View style={styles.group}>
        <Text style={styles.title}>{t("swipe.filter.sport")}</Text>
        <BodyText tone="secondary">{t("swipe.filter.sportHint")}</BodyText>
        <View style={styles.chips}>
          <OptionChip
            label={t("swipe.filter.anySport")}
            role="checkbox"
            selected={form.sportIds.length === 0}
            onPress={() => onChange(clearSports(form))}
          />
          {SPORTS.map((sport) => {
            const look = sportDisplay(sport.id, null);
            return (
              <OptionChip
                key={sport.id}
                label={`${look.emoji} ${look.shortName}`}
                role="checkbox"
                selected={form.sportIds.includes(sport.id)}
                onPress={() => onChange(toggleSport(form, sport.id))}
              />
            );
          })}
        </View>
      </View>
      <DisciplineFields form={form} onChange={onChange} />
      {form.sportIds.length > 0 ? (
        <LevelFields form={form} onChange={onChange} />
      ) : (
        <BodyText tone="secondary">
          {t("swipe.filter.levelNeedsSport")}
        </BodyText>
      )}
    </>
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
  groupTitle: {
    color: color.text.secondary,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
  },
});
