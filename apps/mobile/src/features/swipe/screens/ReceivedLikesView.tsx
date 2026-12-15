import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ErrorView, StateView } from "@/shared/ui";
import { ReceivedLikesList } from "../components/ReceivedLikesList";
import {
  useDecideReceivedLike,
  useReceivedLikes,
} from "../hooks/useReceivedLikes";

/** "Mich geliked": people who liked the viewer and wait for an answer. */
export function ReceivedLikesView() {
  const { t } = useTranslation();
  const router = useRouter();
  const received = useReceivedLikes();
  const decide = useDecideReceivedLike();

  if (received.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (received.isError)
    return (
      <ErrorView
        error={received.error}
        onRetry={() => void received.refetch()}
      />
    );
  if (received.data.items.length === 0) {
    return (
      <StateView
        kind="empty"
        message={t("likes.received.empty")}
        actionLabel={t("likes.toSwipe")}
        onAction={() => router.navigate("/swipe")}
      />
    );
  }
  return (
    <ReceivedLikesList
      items={received.data.items}
      busy={decide.isPending}
      error={decide.error}
      onDecide={(userId, decision) => decide.mutate({ userId, decision })}
    />
  );
}
