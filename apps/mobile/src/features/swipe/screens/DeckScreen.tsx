import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { errorMessage } from "@/shared/lib";
import { color, space } from "@/shared/theme";
import { BodyText, ErrorView, StateView } from "@/shared/ui";
import type { DeckCard, Decision } from "../api/swipe.api";
import { DeckCardView } from "../components/DeckCardView";
import { DecisionButtons } from "../components/DecisionButtons";
import { EmptyDeck } from "../components/EmptyDeck";
import { FilterBar } from "../components/FilterBar";
import { ProfileDetail } from "../components/ProfileDetail";
import { SwipeableCard } from "../components/SwipeableCard";
import { SwipeTutorial } from "../components/SwipeTutorial";
import { useDeck } from "../hooks/useDeck";
import { useDeckFilter } from "../hooks/useDeckFilter";
import { useSwipeGesture } from "../hooks/useSwipeGesture";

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

  const [top, next] = deck.data.items;
  if (top === undefined) {
    return (
      <EmptyDeck
        reason={deck.data.emptyReason}
        filter={filter}
        onReload={() => void deck.refetch()}
      />
    );
  }
  // The filter bar sits above the deck and never scrolls away.
  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <FilterBar filter={filter} />
      <TopCard
        key={top.userId}
        top={top}
        next={next}
        busy={decide.isPending}
        onDecide={(decision) => decide.mutate({ card: top, decision })}
      />
      {decide.isError && (
        <View style={styles.error}>
          <BodyText tone="error">{errorMessage(decide.error, t)}</BodyText>
        </View>
      )}
    </SafeAreaView>
  );
}

type TopCardProps = {
  readonly top: DeckCard;
  readonly next: DeckCard | undefined;
  readonly busy: boolean;
  readonly onDecide: (decision: Decision) => void;
};

/** Top card with the card below it, the buttons and the profile detail; one per person (keyed). */
function TopCard({ top, next, busy, onDecide }: TopCardProps) {
  const gesture = useSwipeGesture(onDecide);
  const [detailOpen, setDetailOpen] = useState(false);
  const decideFromDetail = (decision: Decision) => {
    setDetailOpen(false);
    gesture.fling(decision);
  };
  return (
    <>
      <View style={styles.deck}>
        {next !== undefined && (
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[StyleSheet.absoluteFill, styles.under]}
          >
            <DeckCardView card={next} onOpen={() => undefined} />
          </View>
        )}
        <SwipeableCard gesture={gesture}>
          <DeckCardView card={top} onOpen={() => setDetailOpen(true)} />
        </SwipeableCard>
      </View>
      <DecisionButtons
        name={top.displayName}
        disabled={busy}
        onLike={() => gesture.fling("like")}
        onSkip={() => gesture.fling("skip")}
        likeStyle={gesture.likeButtonStyle}
        skipStyle={gesture.skipButtonStyle}
      />
      <ProfileDetail
        card={detailOpen ? top : undefined}
        onClose={() => setDetailOpen(false)}
        onDecide={decideFromDetail}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
  deck: { flex: 1, marginHorizontal: space[2] },
  under: {
    opacity: 0.55,
    transform: [{ scale: 0.94 }, { translateY: 14 }],
  },
  error: { paddingHorizontal: space[4] },
});
