import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { mediaSource } from "@/shared/api";
import type { Photo } from "@/shared/api";
import { color, fontSize, fontWeight, radius } from "@/shared/theme";
import { initialsOf } from "../model/initials";

type ProfilePhotoProps = {
  readonly name: string;
  readonly photo: Photo | null;
  readonly size: number;
  readonly variant?: "thumb" | "full";
  /** "square" is used on cards: full-size photo with a small corner radius. */
  readonly shape?: "round" | "square";
};

/** Round avatar for the thumb, square-cropped photo for the full variant (cards). */
export function ProfilePhoto({
  name,
  photo,
  size,
  variant = "thumb",
  shape = "round",
}: ProfilePhotoProps) {
  const { t } = useTranslation();
  const box = {
    width: size,
    height: size,
    borderRadius: shape === "round" ? size / 2 : radius.m,
  };
  const label = t("profile.photoOf", { name });
  // A photo that cannot be loaded (network, auth) falls back to the initials.
  const [loadFailed, setLoadFailed] = useState(false);

  if (photo === null || loadFailed) {
    return (
      <View
        accessible
        accessibilityLabel={label}
        style={[styles.fallback, box]}
      >
        <Text style={[styles.initials, { fontSize: size / 3 }]}>
          {initialsOf(name)}
        </Text>
      </View>
    );
  }
  const path = variant === "full" ? photo.fullPath : photo.thumbPath;
  return (
    <Image
      source={mediaSource(path)}
      accessibilityLabel={label}
      contentFit="cover"
      onError={() => setLoadFailed(true)}
      style={[styles.image, box]}
    />
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: color.surface.raised },
  fallback: {
    backgroundColor: color.surface.raised,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: color.accent.default,
    fontWeight: fontWeight.heavy,
    fontSize: fontSize.title3,
  },
});
