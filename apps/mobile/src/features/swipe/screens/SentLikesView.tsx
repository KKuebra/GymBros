import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorView, StateView } from "@/shared/ui";
import type { LikedPerson } from "../api/likes.api";
import { LikesList } from "../components/LikesList";
import { ProfileDetail } from "../components/ProfileDetail";
import { useConfirmWithdraw } from "../hooks/useConfirmWithdraw";
import { useLikes, useWithdrawLike } from "../hooks/useLikes";

/** "Gesendet": everyone the viewer asked; a request can be withdrawn. */
export function SentLikesView() {
  const { t } = useTranslation();
  const router = useRouter();
  const likes = useLikes();
  const withdraw = useWithdrawLike();
  const confirmWithdraw = useConfirmWithdraw(withdraw.mutate);
  const [opened, setOpened] = useState<LikedPerson | undefined>();

  if (likes.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (likes.isError)
    return (
      <ErrorView
        error={likes.error}
        message={t("likes.loadError")}
        onRetry={() => void likes.refetch()}
      />
    );
  if (likes.data.items.length === 0) {
    return (
      <StateView
        kind="empty"
        message={t("likes.empty")}
        actionLabel={t("likes.toSwipe")}
        onAction={() => router.navigate("/swipe")}
      />
    );
  }
  return (
    <>
      <LikesList
        items={likes.data.items}
        busy={withdraw.isPending}
        error={withdraw.error}
        onWithdraw={confirmWithdraw}
        onOpen={setOpened}
      />
      <ProfileDetail card={opened} onClose={() => setOpened(undefined)} />
    </>
  );
}
