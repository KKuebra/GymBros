import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { color, space } from "@/shared/theme";
import { Heading } from "@/shared/ui";
import { LikesSegments } from "../components/LikesSegments";
import { ReceivedLikesView } from "./ReceivedLikesView";
import { SentLikesView } from "./SentLikesView";

type LikesSegment = "received" | "sent";

/** The "Geliked" tab: who liked me ("Mich geliked") and whom I liked ("Von mir geliked"). */
export function LikesScreen() {
  const { t } = useTranslation();
  const [segment, setSegment] = useState<LikesSegment>("received");
  return (
    <SafeAreaView style={styles.screen}>
      <Heading>{t("likes.title")}</Heading>
      <LikesSegments
        segments={[
          { id: "received", label: t("likes.received.segment") },
          { id: "sent", label: t("likes.sent.segment") },
        ]}
        selected={segment}
        onSelect={setSegment}
      />
      <View style={styles.content}>
        {segment === "received" ? <ReceivedLikesView /> : <SentLikesView />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    gap: space[3],
    padding: space[4],
    backgroundColor: color.bg.default,
  },
  content: { flex: 1 },
});
