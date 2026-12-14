import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import type { PickedPhoto } from "../api/profile.api";

const FALLBACK_NAME = "photo.jpg";
const FALLBACK_TYPE = "image/jpeg";

/** Opens the system gallery; the picker asks for access itself where needed. */
export function usePhotoPicker() {
  const [photo, setPhoto] = useState<PickedPhoto | undefined>();
  const [denied, setDenied] = useState(false);

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    setDenied(!permission.granted);
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    const asset = result.assets?.[0];
    if (result.canceled || asset === undefined) return;
    setPhoto({
      uri: asset.uri,
      fileName: asset.fileName ?? FALLBACK_NAME,
      mimeType: asset.mimeType ?? FALLBACK_TYPE,
    });
  };

  return { photo, denied, pick };
}
