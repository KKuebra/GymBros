import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorView, StateView } from "@/shared/ui";
import type { ReceivedLike } from "../api/likes.api";
import type { Decision } from "../api/swipe.api";
import { ProfileDetail } from "../components/ProfileDetail";
import { ReceivedLikesList } from "../components/ReceivedLikesList";
import {
  useDecideReceivedLike,
  useReceivedLikes,
} from "../hooks/useReceivedLikes";

/** "Erhalten": people who want to train with the viewer and wait for an answer. */
export function ReceivedLikesView() {
  const { t } = useTranslation();
  const router = useRouter();
  const received = useReceivedLikes();

  if (received.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (received.isError)
    return (
      <ErrorView
        error={received.error}
        message={t("likes.loadError")}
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
  return <ReceivedGrid items={received.data.items} />;
}

/** The grid plus the profile detail of a tapped tile; both decide the same way. */
function ReceivedGrid({ items }: { readonly items: readonly ReceivedLike[] }) {
  const decide = useDecideReceivedLike();
  const [opened, setOpened] = useState<ReceivedLike | undefined>();
  const decideFromDetail = (decision: Decision) => {
    if (opened !== undefined)
      decide.mutate({ userId: opened.userId, decision });
    setOpened(undefined);
  };
  return (
    <>
      <ReceivedLikesList
        items={items}
        busy={decide.isPending}
        error={decide.error}
        onDecide={(userId, decision) => decide.mutate({ userId, decision })}
        onOpen={setOpened}
      />
      <ProfileDetail
        card={opened}
        onClose={() => setOpened(undefined)}
        onDecide={decideFromDetail}
      />
    </>
  );
}
