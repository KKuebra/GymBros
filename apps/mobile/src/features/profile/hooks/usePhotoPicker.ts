import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { prepareUploadPhoto } from "../api/prepare-photo";
import type { PickedPhoto } from "../api/profile.api";

/** Opens the system gallery; the picker asks for access itself where needed. */
export function usePhotoPicker() {
  const [photo, setPhoto] = useState<PickedPhoto | undefined>();
  const [denied, setDenied] = useState(false);
  const [failed, setFailed] = useState(false);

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
    setFailed(false);
    try {
      setPhoto(await prepareUploadPhoto(asset));
    } catch {
      // Unreadable or unsupported file: tell the user instead of failing silently.
      setFailed(true);
    }
  };

  return { photo, denied, failed, pick };
}
