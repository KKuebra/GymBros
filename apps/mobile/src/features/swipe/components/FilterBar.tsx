import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { color, fontSize, radius, space } from "@/shared/theme";
import { BodyText, Button } from "@/shared/ui";
import type { DeckFilter } from "../api/deck-filter.api";
import { useSaveDeckFilter } from "../hooks/useDeckFilter";
import { describeFilter, removeChip } from "../model/filter-summary";
import type { FilterChip } from "../model/filter-summary";

function noop(): void {}

type FilterBarProps = { readonly filter: DeckFilter | null };

function FilterChips({
  filter,
  chips,
  busy,
  onRemove,
}: {
  readonly filter: DeckFilter;
  readonly chips: readonly FilterChip[];
  readonly busy: boolean;
  readonly onRemove: (next: DeckFilter) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.chips}>
      {chips.map((chip) => (
        <Pressable
          key={chip.key}
          accessibilityRole="button"
          accessibilityLabel={t("swipe.filter.removeChip", {
            label: chip.label,
          })}
          disabled={busy}
          onPress={() => onRemove(removeChip(filter, chip.key))}
          style={styles.chip}
        >
          <Text style={styles.chipText}>{chip.label} ✕</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** The active filter as chips above the deck: tap a chip to drop it, or change / clear all. */
export function FilterBar({ filter }: FilterBarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { save, clear } = useSaveDeckFilter(noop);
  const chips = filter === null ? [] : describeFilter(filter, t);
  const busy = save.isPending || clear.isPending;
  return (
    <View style={styles.bar}>
      {filter === null || chips.length === 0 ? (
        <BodyText tone="secondary">{t("swipe.filter.none")}</BodyText>
      ) : (
        <FilterChips
          filter={filter}
          chips={chips}
          busy={busy}
          onRemove={(next) => save.mutate(next)}
        />
      )}
      <View style={styles.actions}>
        <Button
          label={t("swipe.filter.change")}
          variant="secondary"
          onPress={() => router.push("/deck-filter")}
        />
        {chips.length > 0 && (
          <Button
            label={t("swipe.filter.clearAll")}
            variant="text"
            loading={clear.isPending}
            disabled={busy}
            onPress={() => clear.mutate()}
          />
        )}
      </View>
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
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  chip: {
    paddingVertical: space[1],
    paddingHorizontal: space[3],
    borderRadius: radius.l,
    backgroundColor: color.accent.default,
  },
  chipText: { color: color.text.onAccent, fontSize: fontSize.caption },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
});
