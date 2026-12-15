import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import type { PickedPhoto } from "@/features/profile";
import { errorMessage, fieldErrorMessage } from "@/shared/lib";
import { radius, space } from "@/shared/theme";
import { BodyText, Button, TextField } from "@/shared/ui";
import { POST_CAPTION_MAX_LENGTH } from "../api/training-posts.api";
import { useCamera } from "../hooks/useCamera";
import { useCreatePost } from "../hooks/useCreatePost";

type DraftProps = {
  readonly photo: PickedPhoto;
  readonly onRetake: () => void;
  readonly onDiscard: () => void;
};

type DraftActionsProps = {
  readonly busy: boolean;
  readonly onPost: () => void;
  readonly onRetake: () => void;
  readonly onDiscard: () => void;
};

function DraftActions({
  busy,
  onPost,
  onRetake,
  onDiscard,
}: DraftActionsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Button label={t("community.post")} loading={busy} onPress={onPost} />
      <Button
        label={t("community.retake")}
        variant="text"
        disabled={busy}
        onPress={onRetake}
      />
      <Button
        label={t("common.cancel")}
        variant="text"
        disabled={busy}
        onPress={onDiscard}
      />
    </>
  );
}

/** A taken photo with caption field; posting resets the composer via `onDiscard`. */
function Draft({ photo, onRetake, onDiscard }: DraftProps) {
  const { t } = useTranslation();
  const [caption, setCaption] = useState("");
  const create = useCreatePost(onDiscard);
  const captionError = fieldErrorMessage(create.error, "caption", t);
  return (
    <View style={styles.box}>
      <Image
        source={{ uri: photo.uri }}
        contentFit="cover"
        style={styles.preview}
      />
      <TextField
        label={t("community.caption")}
        hint={t("community.captionHint", { max: POST_CAPTION_MAX_LENGTH })}
        value={caption}
        onChangeText={setCaption}
        maxLength={POST_CAPTION_MAX_LENGTH}
        error={captionError}
      />
      {create.isError && captionError === undefined && (
        <BodyText tone="error">{errorMessage(create.error, t)}</BodyText>
      )}
      <DraftActions
        busy={create.isPending}
        onPost={() => create.mutate({ photo, caption })}
        onRetake={onRetake}
        onDiscard={onDiscard}
      />
    </View>
  );
}

/** Take an instant photo with the camera, add an optional caption, post it. */
export function PostComposer() {
  const { t } = useTranslation();
  const camera = useCamera();
  if (camera.photo !== undefined) {
    return (
      <Draft
        photo={camera.photo}
        onRetake={() => void camera.take()}
        onDiscard={camera.discard}
      />
    );
  }
  return (
    <View style={styles.box}>
      {camera.problem !== undefined && (
        <BodyText tone="error">
          {t(`community.camera.${camera.problem}`)}
        </BodyText>
      )}
      <Button
        label={t("community.takePhoto")}
        onPress={() => void camera.take()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space[3] },
  preview: { width: "100%", aspectRatio: 4 / 5, borderRadius: radius.l },
});
