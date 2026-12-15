import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import { errorMessage } from "@/shared/lib";
import { space } from "@/shared/theme";
import { BodyText, ErrorView, Screen, StateView } from "@/shared/ui";
import { DeckCardView } from "../components/DeckCardView";
import { SwipeableCard } from "../components/SwipeableCard";
import { DecisionButtons } from "../components/DecisionButtons";
import { EmptyDeck } from "../components/EmptyDeck";
import { FilterBar } from "../components/FilterBar";
import { SwipeTutorial } from "../components/SwipeTutorial";
import type { DeckCard } from "../api/swipe.api";
import { useDeck } from "../hooks/useDeck";
import { useDeckFilter } from "../hooks/useDeckFilter";

/** The deck, plus the one-time swipe tutorial on top of every state. */
export function DeckScreen() {
  return (
    <>
      <DeckContent />
      <SwipeTutorial />
    </>
  );
}

function DeckContent() {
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
    <Screen scroll={false}>
      <View style={styles.filter}>
        <FilterBar filter={filter} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <TopCard top={top} decide={decide} />
      </ScrollView>
    </Screen>
  );
}

type TopCardProps = {
  readonly top: DeckCard;
  readonly decide: ReturnType<typeof useDeck>["decide"];
};

function TopCard({ top, decide }: TopCardProps) {
  const { t } = useTranslation();
  return (
    <>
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
    </>
  );
}

// The filter bar stays outside the scroll view, so it is always visible.
const styles = StyleSheet.create({
  filter: { padding: space[4], paddingBottom: space[2] },
  content: { padding: space[4], gap: space[4] },
});
