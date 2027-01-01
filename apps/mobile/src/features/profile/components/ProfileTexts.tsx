import { useTranslation } from "react-i18next";
import { View } from "react-native";
import type { ProfileDetails } from "@/shared/api";
import { BodyText } from "@/shared/ui";
import { describeFocus } from "../model/profile-details";

/** "Darin bin ich stark" and "Suche Partner für" as read-only lines; nothing when both are empty. */
export function ProfileTexts({
  details,
}: {
  readonly details: ProfileDetails;
}) {
  const { t } = useTranslation();
  const { strengthText, seekingText, seekingFocus } = details;
  return (
    <View>
      {strengthText !== null && (
        <BodyText>
          {t("profile.texts.strengthShown", { text: strengthText })}
        </BodyText>
      )}
      {seekingFocus.length > 0 && (
        <BodyText>
          {t("profile.texts.seekingFocusShown", {
            focus: describeFocus(seekingFocus),
          })}
        </BodyText>
      )}
      {seekingText !== null && <BodyText>{seekingText}</BodyText>}
    </View>
  );
}
