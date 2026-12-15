import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { prepareUploadPhoto } from "@/features/profile";
import type { PickedPhoto } from "@/features/profile";

export type CameraProblem = "denied" | "unavailable";

/** Instant photo: camera only, no gallery. Works in Expo Go. */
export function useCamera() {
  const [photo, setPhoto] = useState<PickedPhoto | undefined>();
  const [problem, setProblem] = useState<CameraProblem | undefined>();

  const take = async () => {
    setProblem(undefined);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return setProblem("denied");
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.8,
      });
      const asset = result.assets?.[0];
      if (result.canceled || asset === undefined) return;
      setPhoto(await prepareUploadPhoto(asset));
    } catch {
      // The iOS simulator has no camera; the picker throws instead of returning.
      setProblem("unavailable");
    }
  };

  return { photo, problem, take, discard: () => setPhoto(undefined) };
}
