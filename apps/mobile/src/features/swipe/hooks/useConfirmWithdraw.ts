import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import type { LikedPerson } from "../api/likes.api";

/** Asks for confirmation (matched likes end the match too), then withdraws. */
export function useConfirmWithdraw(
  withdraw: (userId: string) => void,
): (person: LikedPerson) => void {
  const { t } = useTranslation();
  return (person) =>
    Alert.alert(
      t("likes.withdrawTitle"),
      t(person.matched ? "likes.confirmMatched" : "likes.confirmOpen", {
        name: person.displayName,
      }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("likes.withdrawYes"),
          style: "destructive",
          onPress: () => withdraw(person.userId),
        },
      ],
    );
}
