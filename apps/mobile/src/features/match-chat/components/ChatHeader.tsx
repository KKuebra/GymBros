import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { Photo } from "@/shared/api";
import { space } from "@/shared/theme";
import { Button, Heading, RoundButton } from "@/shared/ui";
import { Avatar } from "./Avatar";

type ChatHeaderProps = {
  readonly name: string;
  readonly photo: Photo | null;
  readonly onBack: () => void;
  readonly onEnd: () => void;
};

export function ChatHeader({ name, photo, onBack, onEnd }: ChatHeaderProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <RoundButton
        icon="chevron-back"
        label={t("common.back")}
        variant="onPhotoDark"
        size="s"
        onPress={onBack}
      />
      <Avatar name={name} photo={photo} />
      <Heading level={2}>{name}</Heading>
      <Button label={t("match.chat.unmatch")} variant="text" onPress={onEnd} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: space[2],
    paddingHorizontal: space[2],
  },
});
