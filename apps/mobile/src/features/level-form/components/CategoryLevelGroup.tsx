import { useTranslation } from "react-i18next";
import { LEVELS } from "@/shared/api";
import type { Category, Level } from "@/shared/api";
import { ChoiceGroup } from "@/shared/ui";
import type { ChoiceOption } from "@/shared/ui";

const NONE = "none";
type Choice = Level | typeof NONE;

type CategoryLevelGroupProps = {
  readonly category: Category;
  readonly level: Level | undefined;
  readonly onChange: (level: Level | undefined) => void;
};

/** The levels of one sport with their always-visible descriptions. */
export function CategoryLevelGroup({
  category,
  level,
  onChange,
}: CategoryLevelGroupProps) {
  const { t } = useTranslation();
  const options: ChoiceOption<Choice>[] = [
    { value: NONE, label: t("levels.none") },
    ...LEVELS.map((value) => ({
      value,
      label: t(`levels.level.${value}`),
      description: t(`levels.description.${value}`),
    })),
  ];

  return (
    <ChoiceGroup<Choice>
      title={t(`levels.category.${category}`)}
      options={options}
      selected={level ?? NONE}
      onSelect={(choice) => onChange(choice === NONE ? undefined : choice)}
    />
  );
}
