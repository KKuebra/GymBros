import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color, space } from "@/shared/theme";
import { ErrorView, Heading, StateView } from "@/shared/ui";
import { MatchRow } from "../components/MatchRow";
import { useMatches } from "../hooks/useMatches";

export function MatchesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const matches = useMatches();

  if (matches.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (matches.isError) {
    return (
      <ErrorView error={matches.error} onRetry={() => void matches.refetch()} />
    );
  }
  if (matches.data.items.length === 0) {
    return (
      <StateView
        kind="empty"
        message={t("match.list.empty")}
        actionLabel={t("match.list.toSwipe")}
        onAction={() => router.navigate("/swipe")}
      />
    );
  }
  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <Heading>{t("match.list.title")}</Heading>
      <FlatList
        data={matches.data.items}
        keyExtractor={(item) => item.matchId}
        renderItem={({ item }) => (
          <MatchRow
            match={item}
            onPress={() => router.push(`/chat/${item.matchId}`)}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: space[3],
    backgroundColor: color.bg.default,
    paddingHorizontal: space[4],
    paddingTop: space[1],
  },
});
