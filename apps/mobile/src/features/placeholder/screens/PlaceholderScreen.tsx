import logo from "@assets/logo.jpeg";
import { color, space } from "@/shared/theme";
import { useTranslation } from "react-i18next";
import { Image, ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Temporary start screen (GB-002). The first feature with a start screen replaces it.
// No fixed width or height on any text ancestor, so text can grow to 200 % and the
// ScrollView keeps it reachable in landscape.
export function PlaceholderScreen() {
  const { t } = useTranslation();

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          source={logo}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t("common.appName")}
          resizeMode="contain"
          style={styles.logo}
        />
        <Text style={styles.status}>{t("placeholder.status")}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: space[4],
  },
  logo: { width: "100%", aspectRatio: 3 / 2 },
  status: { color: color.text.primary, fontSize: 16, textAlign: "center" },
});
