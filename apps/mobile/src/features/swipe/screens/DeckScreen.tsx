import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import { BodyText, ErrorView, Screen, StateView } from "@/shared/ui";
import { DeckCardView } from "../components/DeckCardView";
import { SwipeableCard } from "../components/SwipeableCard";
import { DecisionButtons } from "../components/DecisionButtons";
import { EmptyDeck } from "../components/EmptyDeck";
import { FilterBar } from "../components/FilterBar";
import { useDeck } from "../hooks/useDeck";
import { useDeckFilter } from "../hooks/useDeckFilter";

export function DeckScreen() {
  const { t } = useTranslation();
  const { deck, decide } = useDeck();
  const filter = useDeckFilter().data?.filter ?? null;

  if (deck.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (deck.isError)
    return <ErrorView error={deck.error} onRetry={() => void deck.refetch()} />;

  const top = deck.data.items[0];
  if (top === undefined) {
    return (
      <EmptyDeck
        reason={deck.data.emptyReason}
        filter={filter}
        onReload={() => void deck.refetch()}
      />
    );
  }
  return (
    <Screen>
      <FilterBar filter={filter} />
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
