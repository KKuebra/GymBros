import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View, useWindowDimensions } from "react-native";
import { errorMessage } from "@/shared/lib";
import { space } from "@/shared/theme";
import { BodyText } from "@/shared/ui";
import { CountLine } from "./CountLine";

type LikesGridProps<T extends { readonly userId: string }> = {
  readonly items: readonly T[];
  /** Subline above the grid: highlighted count and the rest of the sentence. */
  readonly count: string;
  readonly countRest: string;
  /** Error of the last action (like back, skip, withdraw), `null` if none. */
  readonly error: unknown;
  readonly renderTile: (item: T) => ReactElement;
};

const COLUMNS = 2;
const GAP = 10;

/** Two-column photo grid of the "Geliked" tab. */
export function LikesGrid<T extends { readonly userId: string }>({
  items,
  count,
  countRest,
  error,
  renderTile,
}: LikesGridProps<T>) {
  const { t } = useTranslation();
  // Fixed width, so a single tile in the last row keeps the column width.
  const tileWidth =
    (useWindowDimensions().width - 2 * space[3] - GAP) / COLUMNS;
  const header = (
    <View>
      <CountLine count={count} rest={countRest} />
      {error !== null && (
        <BodyText tone="error">{errorMessage(error, t)}</BodyText>
      )}
    </View>
  );
  return (
    <FlatList
      data={items}
      numColumns={COLUMNS}
      keyExtractor={(item) => item.userId}
      ListHeaderComponent={header}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => (
        <View style={{ width: tileWidth }}>{renderTile(item)}</View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { gap: GAP },
  content: { gap: GAP, paddingHorizontal: space[3], paddingBottom: space[4] },
});
