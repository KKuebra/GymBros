import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import { BodyText, ErrorView, Screen, StateView } from "@/shared/ui";
import { DeckCardView } from "../components/DeckCardView";
import { SwipeableCard } from "../components/SwipeableCard";
import { DecisionButtons } from "../components/DecisionButtons";
import { useDeck } from "../hooks/useDeck";

export function DeckScreen() {
  const { t } = useTranslation();
  const { deck, decide } = useDeck();

  if (deck.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (deck.isError)
    return <ErrorView error={deck.error} onRetry={() => void deck.refetch()} />;

  const top = deck.data.items[0];
  if (top === undefined) {
    return (
      <StateView
        kind="empty"
        message={t(`swipe.empty.${deck.data.emptyReason ?? "NO_ONE_IN_SCOPE"}`)}
        actionLabel={t("swipe.refresh")}
        onAction={() => void deck.refetch()}
      />
    );
  }
  return (
    <Screen>
      <SwipeableCard
        key={top.userId}
        onDecide={(decision) => decide.mutate({ card: top, decision })}
      >
        <DeckCardView card={top} />
      </SwipeableCard>
      {decide.isError && (
        <BodyText tone="error">{errorMessage(decide.error, t)}</BodyText>
      )}
      <DecisionButtons
        name={top.displayName}
        disabled={decide.isPending}
        onLike={() => decide.mutate({ card: top, decision: "like" })}
        onSkip={() => decide.mutate({ card: top, decision: "skip" })}
      />
    </Screen>
  );
}
