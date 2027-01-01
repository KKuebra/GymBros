import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { Photo } from "@/shared/api";
import { color, space } from "@/shared/theme";
import { BodyText, Button, PhotoPreview } from "@/shared/ui";
import type { PickedPhoto } from "../api/profile.api";
import { ProfilePhoto } from "./ProfilePhoto";

const PREVIEW_SIZE = 160;

type PhotoPickerProps = {
  /** The photo picked in this session; wins over the stored one. */
  readonly photo: PickedPhoto | undefined;
  /** The stored photo of an existing profile. */
  readonly stored: Photo | null;
  readonly name: string;
  readonly denied: boolean;
  readonly failed: boolean;
  readonly onPick: () => void;
};

function Preview({
  photo,
  stored,
  name,
}: Pick<PhotoPickerProps, "photo" | "stored" | "name">) {
  const { t } = useTranslation();
  if (photo !== undefined)
    return (
      <PhotoPreview
        uri={photo.uri}
        label={t("profile.photoPreview")}
        shape="circle"
      />
    );
  if (stored !== null)
    return (
      <View style={styles.center}>
        <ProfilePhoto
          name={name}
          photo={stored}
          size={PREVIEW_SIZE}
          variant="full"
        />
      </View>
    );
  return (
    <View style={[styles.placeholder, styles.center]}>
      <Ionicons name="camera" size={48} color={color.text.secondary} />
    </View>
  );
}

export function PhotoPicker(props: PhotoPickerProps) {
  const { t } = useTranslation();
  const { photo, stored, denied, failed, onPick } = props;
  const hasPhoto = photo !== undefined || stored !== null;
  return (
    <View style={styles.box}>
      <Preview photo={photo} stored={stored} name={props.name} />
      <BodyText tone="secondary">
        {photo === undefined
          ? t("profile.photoNone")
          : t("profile.photoChosen")}
      </BodyText>
      {denied && (
        <BodyText tone="error">{t("profile.permissionDenied")}</BodyText>
      )}
      {failed && <BodyText tone="error">{t("profile.photoFailed")}</BodyText>}
      <Button
        label={t(hasPhoto ? "profile.replacePhoto" : "profile.pickPhoto")}
        variant="secondary"
        onPress={onPick}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space[3], alignItems: "stretch" },
  center: { alignSelf: "center" },
  placeholder: {
    width: PREVIEW_SIZE,
    height: PREVIEW_SIZE,
    borderRadius: PREVIEW_SIZE / 2,
    backgroundColor: color.surface.raised,
    alignItems: "center",
    justifyContent: "center",
  },
});
