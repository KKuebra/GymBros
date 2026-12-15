import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { useDeletePost } from "./useOwnPosts";

/** Returns a function that asks "delete this post?" and deletes on confirmation. */
export function useConfirmDelete(postId: string): () => void {
  const { t } = useTranslation();
  const remove = useDeletePost();
  return () =>
    Alert.alert(t("community.deleteTitle"), t("community.deleteText"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("community.delete"),
        style: "destructive",
        onPress: () => remove.mutate(postId),
      },
    ]);
}
