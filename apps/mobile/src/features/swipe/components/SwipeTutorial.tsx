import { useTranslation } from "react-i18next";
import { Modal, StyleSheet, View } from "react-native";
import { color, radius, space } from "@/shared/theme";
import { BodyText, Button, Heading } from "@/shared/ui";
import { useSwipeTutorial } from "../hooks/useSwipeTutorial";

const TIPS = ["like", "skip", "details"] as const;

/** One-time overlay on the first deck visit; dismissing it is remembered on the device. */
export function SwipeTutorial() {
  const { t } = useTranslation();
  const { visible, dismiss } = useSwipeTutorial();
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={dismiss}>
      <View style={styles.backdrop}>
        <View style={styles.panel}>
          <Heading>{t("swipe.tutorial.title")}</Heading>
          {TIPS.map((tip) => (
            <BodyText key={tip}>{t(`swipe.tutorial.${tip}`)}</BodyText>
          ))}
          <Button label={t("swipe.tutorial.dismiss")} onPress={dismiss} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: space[4],
    backgroundColor: color.bg.default,
  },
  panel: {
    gap: space[3],
    padding: space[4],
    borderRadius: radius.l,
    backgroundColor: color.surface.raised,
  },
});
