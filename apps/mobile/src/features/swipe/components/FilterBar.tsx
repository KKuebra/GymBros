import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { color, radius, space } from "@/shared/theme";
import { BodyText, Button } from "@/shared/ui";
import type { DeckFilter } from "../api/deck-filter.api";
import { describeFilter } from "../model/filter-summary";

/** The active filter as text above the deck, with the way to change it. */
export function FilterBar({ filter }: { readonly filter: DeckFilter | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const parts = filter === null ? [] : describeFilter(filter, t);
  const text =
    parts.length === 0
      ? t("swipe.filter.none")
      : t("swipe.filter.active", { parts: parts.join(" · ") });
  return (
    <View style={styles.bar}>
      <BodyText tone="secondary">{text}</BodyText>
      <Button
        label={t("swipe.filter.change")}
        variant="secondary"
        onPress={() => router.push("/deck-filter")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    gap: space[2],
    padding: space[3],
    borderRadius: radius.m,
    backgroundColor: color.surface.raised,
  },
});
