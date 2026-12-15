import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { errorMessage } from "@/shared/lib";
import { color, space } from "@/shared/theme";
import { BodyText, Heading } from "@/shared/ui";
import type { LikedPerson } from "../api/likes.api";
import { LikeRow } from "./LikeRow";

type LikesListProps = {
  readonly items: readonly LikedPerson[];
  readonly busy: boolean;
  readonly error: unknown;
  readonly onWithdraw: (person: LikedPerson) => void;
};

export function LikesList({ items, busy, error, onWithdraw }: LikesListProps) {
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.screen}>
      <Heading>{t("likes.title")}</Heading>
      {error !== null && (
        <BodyText tone="error">{errorMessage(error, t)}</BodyText>
      )}
      <FlatList
        data={items}
        keyExtractor={(item) => item.userId}
        renderItem={({ item }) => (
          <LikeRow
            person={item}
            busy={busy}
            onWithdraw={() => onWithdraw(item)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default, padding: space[4] },
});
