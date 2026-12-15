import { useTranslation } from "react-i18next";
import { SPORTS } from "@/shared/api";
import type { Sport, SportId } from "@/shared/api";
import { SelectField } from "@/shared/ui";

type SportFieldsProps = {
  readonly sport: Sport | undefined;
  readonly disciplineId: string | undefined;
  readonly onSportChange: (sportId: SportId) => void;
  readonly onDisciplineChange: (disciplineId: string) => void;
};

/** Sport dropdown, plus the discipline dropdown for sports that have disciplines. */
export function SportFields({
  sport,
  disciplineId,
  onSportChange,
  onDisciplineChange,
}: SportFieldsProps) {
  const { t } = useTranslation();
  const common = {
    placeholder: t("levels.placeholder"),
    cancelLabel: t("levels.cancel"),
  };
  return (
    <>
      <SelectField
        {...common}
        label={t("levels.sportQuestion")}
        options={SPORTS.map(({ id, label }) => ({ value: id, label }))}
        selected={sport?.id}
        onSelect={onSportChange}
      />
      {sport?.disciplines && (
        <SelectField
          {...common}
          label={sport.disciplineLabel ?? ""}
          options={sport.disciplines.map(({ id, label }) => ({
            value: id,
            label,
          }))}
          selected={disciplineId}
          onSelect={onDisciplineChange}
        />
      )}
    </>
  );
}
