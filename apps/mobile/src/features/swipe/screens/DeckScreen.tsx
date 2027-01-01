import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { errorMessage } from "@/shared/lib";
import { color, space } from "@/shared/theme";
import { BodyText, ErrorView, StateView } from "@/shared/ui";
import type { DeckCard, Decision } from "../api/swipe.api";
import { DeckCardView } from "../components/DeckCardView";
import { DecisionButtons } from "../components/DecisionButtons";
import { EmptyDeck } from "../components/EmptyDeck";
import { FilterBar } from "../components/FilterBar";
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
  // Measured here, outside the keyed card, so every new card starts at full height.
  const [pageHeight, setPageHeight] = useState<number>();

  if (deck.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (deck.isError)
    return <DeckError error={deck.error} onRetry={() => void deck.refetch()} />;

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
        pageHeight={pageHeight}
        onDeckLayout={(event) => setPageHeight(event.nativeEvent.layout.height)}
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

type DeckErrorProps = { readonly error: unknown; readonly onRetry: () => void };

function DeckError({ error, onRetry }: DeckErrorProps) {
  const { t } = useTranslation();
  return (
    <ErrorView error={error} message={t("swipe.loadError")} onRetry={onRetry} />
  );
}

type TopCardProps = {
  readonly top: DeckCard;
  readonly next: DeckCard | undefined;
  /** Height of the deck area; the cards wait for it so the photo fills the card. */
  readonly pageHeight: number | undefined;
  readonly onDeckLayout: (event: LayoutChangeEvent) => void;
  readonly busy: boolean;
  readonly onDecide: (decision: Decision) => void;
};

/**
 * Top card with the card below it and the buttons; one per person (keyed), so
 * the next card starts scrolled to the top.
 */
function TopCard({ top, busy, onDecide, ...stack }: TopCardProps) {
  const gesture = useSwipeGesture(onDecide);
  return (
    <>
      <CardStack {...stack} top={top} gesture={gesture} />
      <DecisionButtons
        name={top.displayName}
        disabled={busy}
        onLike={() => gesture.fling("like")}
        onSkip={() => gesture.fling("skip")}
        likeStyle={gesture.likeButtonStyle}
        skipStyle={gesture.skipButtonStyle}
      />
    </>
  );
}

type CardStackProps = Pick<
  TopCardProps,
  "top" | "next" | "pageHeight" | "onDeckLayout"
> & { readonly gesture: ReturnType<typeof useSwipeGesture> };

/** The swipeable top card over the next one; both wait for the measured height. */
function CardStack({
  top,
  next,
  pageHeight,
  onDeckLayout,
  gesture,
}: CardStackProps) {
  return (
    <View style={styles.deck} onLayout={onDeckLayout}>
      {pageHeight !== undefined && next !== undefined && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, styles.under]}
        >
          <DeckCardView
            card={next}
            pageHeight={pageHeight}
            scrollEnabled={false}
          />
        </View>
      )}
      {pageHeight !== undefined && (
        <SwipeableCard gesture={gesture}>
          <DeckCardView
            card={top}
            pageHeight={pageHeight}
            scrollEnabled={gesture.scrollEnabled}
          />
        </SwipeableCard>
      )}
    </View>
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
