import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { deleteMatch } from "../api/match-chat.api";
import { MATCHES_KEY } from "./useMatches";

/** Asks for confirmation, then ends the match for both and leaves the chat. */
export function useEndMatch(matchId: string): () => void {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();

  const end = () =>
    void deleteMatch(matchId)
      .then(() => queryClient.invalidateQueries({ queryKey: MATCHES_KEY }))
      .then(() => router.back())
      // A failed delete leaves the user in the chat; tapping again retries.
      .catch(() => undefined);

  return () =>
    Alert.alert(t("match.chat.unmatch"), t("match.chat.unmatchConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("match.chat.unmatchYes"), style: "destructive", onPress: end },
    ]);
}
