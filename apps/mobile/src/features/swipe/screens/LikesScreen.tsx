import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color, fontSize, fontWeight, space } from "@/shared/theme";
import { LikesSegments } from "../components/LikesSegments";
import { ReceivedLikesView } from "./ReceivedLikesView";
import { SentLikesView } from "./SentLikesView";

type LikesSegment = "received" | "sent";

/** The "Geliked" tab: who liked me ("Mich geliked") and whom I liked ("Von mir geliked"). */
export function LikesScreen() {
  const { t } = useTranslation();
  const [segment, setSegment] = useState<LikesSegment>("received");
  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {t("likes.title")}
        </Text>
        <LikesSegments
          segments={[
            { id: "received", label: t("likes.received.segment") },
            { id: "sent", label: t("likes.sent.segment") },
          ]}
          selected={segment}
          onSelect={setSegment}
        />
      </View>
      <View style={styles.content}>
        {segment === "received" ? <ReceivedLikesView /> : <SentLikesView />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
  header: {
    gap: space[3],
    paddingTop: space[1],
    paddingHorizontal: space[4],
    paddingBottom: space[3],
  },
  title: {
    color: color.text.primary,
    fontSize: fontSize.screenTitle,
    fontWeight: fontWeight.heavy,
    fontStyle: "italic",
  },
  content: { flex: 1 },
});
