import { useTranslation } from "react-i18next";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { BodyText, Button } from "@/shared/ui";
import { space } from "@/shared/theme";
import type { PickedPhoto } from "../api/profile.api";

const PREVIEW_SIZE = 160;

type PhotoPickerProps = {
  readonly photo: PickedPhoto | undefined;
  readonly denied: boolean;
  readonly replacing: boolean;
  readonly onPick: () => void;
};

export function PhotoPicker({
  photo,
  denied,
  replacing,
  onPick,
}: PhotoPickerProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.box}>
      {photo !== undefined && (
        <Image
          source={{ uri: photo.uri }}
          contentFit="cover"
          style={styles.preview}
        />
      )}
      <BodyText tone="secondary">
        {photo === undefined
          ? t("profile.photoNone")
          : t("profile.photoChosen")}
      </BodyText>
      {denied && (
        <BodyText tone="error">{t("profile.permissionDenied")}</BodyText>
      )}
      <Button
        label={t(
          replacing || photo !== undefined
            ? "profile.replacePhoto"
            : "profile.pickPhoto",
        )}
        variant="secondary"
        onPress={onPick}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space[3], alignItems: "stretch" },
  preview: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: PREVIEW_SIZE / 2,
    alignSelf: "center",
  },
});
