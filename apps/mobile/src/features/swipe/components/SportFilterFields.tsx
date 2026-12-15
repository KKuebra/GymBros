import { useTranslation } from "react-i18next";
import { CATEGORIES, LEVELS } from "@/shared/api";
import type { Category, Level } from "@/shared/api";
import { BodyText, ChoiceGroup } from "@/shared/ui";
import type { ChoiceOption } from "@/shared/ui";
import type { FilterForm } from "../model/filter-form";

const ANY = "any";
type SportChoice = Category | typeof ANY;

type SportFilterFieldsProps = {
  readonly form: FilterForm;
  readonly onChange: (next: FilterForm) => void;
};

function LevelRangeFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  const levels: ChoiceOption<Level>[] = LEVELS.map((value) => ({
    value,
    label: t(`levels.level.${value}`),
  }));
  return (
    <>
      <BodyText tone="secondary">{t("swipe.filter.levelHint")}</BodyText>
      <ChoiceGroup<Level>
        title={t("swipe.filter.levelFrom")}
        options={levels}
        selected={form.levelFrom}
        onSelect={(levelFrom) => onChange({ ...form, levelFrom })}
      />
      <ChoiceGroup<Level>
        title={t("swipe.filter.levelTo")}
        options={levels}
        selected={form.levelTo}
        onSelect={(levelTo) => onChange({ ...form, levelTo })}
      />
    </>
  );
}

/** Training type (or "all") and, for a chosen type, the level range. */
export function SportFilterFields({ form, onChange }: SportFilterFieldsProps) {
  const { t } = useTranslation();
  const sports: ChoiceOption<SportChoice>[] = [
    { value: ANY, label: t("swipe.filter.anyCategory") },
    ...CATEGORIES.map((value) => ({
      value,
      label: t(`levels.category.${value}`),
    })),
  ];
  return (
    <>
      <ChoiceGroup<SportChoice>
        title={t("swipe.filter.category")}
        options={sports}
        selected={form.category ?? ANY}
        onSelect={(choice) =>
          onChange({ ...form, category: choice === ANY ? undefined : choice })
        }
      />
      {form.category !== undefined && (
        <LevelRangeFields form={form} onChange={onChange} />
      )}
    </>
  );
}
