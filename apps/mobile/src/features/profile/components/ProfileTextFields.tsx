import { useTranslation } from "react-i18next";
import { PROFILE_TEXT_MAX_LENGTH } from "@/shared/api";
import { BodyText, Heading, TextField } from "@/shared/ui";
import type { DetailsDraft } from "../model/profile-details";
import { SeekingFocusPicker } from "./SeekingFocusPicker";

type ProfileTextFieldsProps = {
  readonly draft: DetailsDraft;
  readonly onChange: (next: DetailsDraft) => void;
  readonly strengthError?: string | undefined;
  readonly seekingError?: string | undefined;
};

/** The optional profile texts: "Darin bin ich stark" and "Suche Partner für" (choice plus free text). */
export function ProfileTextFields({
  draft,
  onChange,
  strengthError,
  seekingError,
}: ProfileTextFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <TextField
        label={t("profile.texts.strength")}
        hint={t("profile.texts.strengthHint", { max: PROFILE_TEXT_MAX_LENGTH })}
        value={draft.strengthText}
        onChangeText={(strengthText) => onChange({ ...draft, strengthText })}
        maxLength={PROFILE_TEXT_MAX_LENGTH}
        error={strengthError}
      />
      <Heading level={2}>{t("profile.texts.seeking")}</Heading>
      <BodyText tone="secondary">{t("profile.texts.seekingHint")}</BodyText>
      <SeekingFocusPicker
        selected={draft.seekingFocus}
        onChange={(seekingFocus) => onChange({ ...draft, seekingFocus })}
      />
      <TextField
        label={t("profile.texts.seekingText")}
        hint={t("profile.texts.seekingTextHint", {
          max: PROFILE_TEXT_MAX_LENGTH,
        })}
        value={draft.seekingText}
        onChangeText={(seekingText) => onChange({ ...draft, seekingText })}
        maxLength={PROFILE_TEXT_MAX_LENGTH}
        error={seekingError}
      />
    </>
  );
}
