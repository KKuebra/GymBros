import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color } from "@/shared/theme";
import { StateView } from "@/shared/ui";
import type { DeckFilter } from "../api/deck-filter.api";
import type { EmptyReason } from "../api/swipe.api";
import { FilterBar } from "./FilterBar";

type EmptyDeckProps = {
  readonly reason: EmptyReason | null;
  readonly filter: DeckFilter | null;
  readonly onReload: () => void;
};

/** Empty deck: the filter stays visible; a too narrow filter offers to change it. */
export function EmptyDeck({ reason, filter, onReload }: EmptyDeckProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const tooNarrow = reason === "NO_ONE_FITS_FILTER";
  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <FilterBar filter={filter} />
      <StateView
        kind="empty"
        message={t(`swipe.empty.${reason ?? "NO_ONE_IN_SCOPE"}`)}
        actionLabel={t(tooNarrow ? "swipe.filter.change" : "swipe.refresh")}
        onAction={tooNarrow ? () => router.push("/deck-filter") : onReload}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
});
