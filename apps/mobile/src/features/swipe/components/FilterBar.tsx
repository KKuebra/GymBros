import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import { Logo } from "@/shared/ui";
import type { DeckFilter } from "../api/deck-filter.api";
import { useSaveDeckFilter } from "../hooks/useDeckFilter";
import type { FilterChip } from "../model/filter-summary";
import { describeFilter, removeChip } from "../model/filter-summary";
import { FilterChipButton } from "./FilterChipButton";

function noop(): void {}

const LOGO_HEIGHT = 44;

/** Sticky top bar: logo, Filter button with count, and the active filters as wrapping chips. */
export function FilterBar({ filter }: { readonly filter: DeckFilter | null }) {
  const { t } = useTranslation();
  const { save, clear } = useSaveDeckFilter(noop);
  const chips = filter === null ? [] : describeFilter(filter, t);
  const busy = save.isPending || clear.isPending;
  const router = useRouter();
  const pressChip = (filter: DeckFilter, chip: FilterChip): void =>
    chip.action === "open"
      ? router.push("/deck-filter")
      : save.mutate(removeChip(filter, chip.key));
  return (
    <View>
      <View style={styles.top}>
        <View style={styles.logo}>
          <Logo height={LOGO_HEIGHT} />
        </View>
        <FilterButton count={chips.length} />
      </View>
      <View style={styles.chips}>
        {filter === null || chips.length === 0 ? (
          <Text style={styles.none}>{t("swipe.filter.none")}</Text>
        ) : (
          chips.map((chip) => (
            <FilterChipButton
              key={chip.key}
              chip={chip}
              disabled={busy}
              onPress={() => pressChip(filter, chip)}
            />
          ))
        )}
      </View>
    </View>
  );
}

function FilterButton({ count }: { readonly count: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        count > 0
          ? t("swipe.filter.openWithCount", { count })
          : t("swipe.filter.open")
      }
      onPress={() => router.push("/deck-filter")}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons name="options-outline" size={20} color={color.text.primary} />
      <Text style={styles.buttonLabel}>{t("swipe.filter.open")}</Text>
      {count > 0 && (
        <View style={styles.count}>
          <Text style={styles.countText}>{count}</Text>
        </View>
      )}
    </Pressable>
  );
}

const COUNT_SIZE = 18;

const styles = StyleSheet.create({
  top: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: space[4],
  },
  logo: { marginLeft: -space[3] },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: color.border.strong,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  buttonLabel: {
    color: color.text.primary,
    fontSize: fontSize.caption,
    fontWeight: fontWeight.semibold,
  },
  count: {
    minWidth: COUNT_SIZE,
    height: COUNT_SIZE,
    paddingHorizontal: space[1],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: color.accent.default,
  },
  countText: {
    color: color.text.onAccent,
    fontSize: fontSize.tab,
    fontWeight: fontWeight.heavy,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    paddingTop: 2,
    paddingHorizontal: space[3],
    paddingBottom: 10,
  },
  none: { color: color.text.secondary, fontSize: fontSize.caption },
});
