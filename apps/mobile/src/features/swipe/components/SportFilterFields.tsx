import { useTranslation } from "react-i18next";
import { sportDisplay } from "@/features/level-form";
import { SPORTS, TRAINING_LEVELS } from "@/shared/api";
import type { SportId, TrainingLevel } from "@/shared/api";
import { BodyText, ChoiceGroup } from "@/shared/ui";
import type { ChoiceOption } from "@/shared/ui";
import type { FilterForm, LevelMode } from "../model/filter-form";

const ANY = "any";
type SportChoice = SportId | typeof ANY;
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

function DisciplineFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  const sport = SPORTS.find((candidate) => candidate.id === form.sportId);
  if (sport?.disciplines === undefined) return null;
  const options: ChoiceOption<string>[] = [
    { value: ANY, label: t("swipe.filter.anyDiscipline") },
    ...sport.disciplines.map(({ id }) => {
      const discipline = sportDisplay(sport.id, id);
      return {
        value: id,
        label: `${discipline.emoji} ${discipline.shortName}`,
      };
    }),
  ];
  return (
    <ChoiceGroup<string>
      layout="chips"
      title={t("swipe.filter.discipline")}
      options={options}
      selected={form.disciplineId ?? ANY}
      onSelect={(choice) =>
        onChange({ ...form, disciplineId: choice === ANY ? undefined : choice })
      }
    />
  );
}

/** Sport (or "all"), its discipline and an optional level range. */
export function SportFilterFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  const sports: ChoiceOption<SportChoice>[] = [
    { value: ANY, label: t("swipe.filter.anySport") },
    ...SPORTS.map((sport) => {
      const look = sportDisplay(sport.id, null);
      return { value: sport.id, label: `${look.emoji} ${look.shortName}` };
    }),
  ];
  return (
    <>
      <ChoiceGroup<SportChoice>
        layout="chips"
        title={t("swipe.filter.sport")}
        options={sports}
        selected={form.sportId ?? ANY}
        onSelect={(choice) =>
          onChange({
            ...form,
            sportId: choice === ANY ? undefined : choice,
            disciplineId: undefined,
          })
        }
      />
      {form.sportId !== undefined && (
        <>
          <DisciplineFields form={form} onChange={onChange} />
          <LevelFields form={form} onChange={onChange} />
        </>
      )}
    </>
  );
}
