import { Image } from "expo-image";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { mediaSource } from "@/shared/api";
import type { Photo } from "@/shared/api";
import { color, fontWeight } from "@/shared/theme";
import { initialsOf } from "../model/initials";

type CoverPhotoProps = {
  readonly name: string;
  readonly photo: Photo | null;
  /** Blur for the match background (styleguide §12.4); 0 = sharp. */
  readonly blurRadius?: number;
};

const INITIALS_SIZE = 96;

/** Full-size photo that fills its parent (deck card, profile hero, tiles); initials without a photo. */
export function CoverPhoto({ name, photo, blurRadius = 0 }: CoverPhotoProps) {
  const { t } = useTranslation();
  const label = t("profile.photoOf", { name });
  // A photo that cannot be loaded (network, auth) falls back to the initials.
  const [loadFailed, setLoadFailed] = useState(false);

  if (photo === null || loadFailed) {
    return (
      <View accessible accessibilityLabel={label} style={styles.fallback}>
        <Text style={styles.initials}>{initialsOf(name)}</Text>
      </View>
    );
  }
  return (
    <Image
      source={mediaSource(photo.fullPath)}
      accessibilityLabel={label}
      contentFit="cover"
      contentPosition="top"
      cachePolicy="memory-disk"
      transition={150}
      blurRadius={blurRadius}
      onError={() => setLoadFailed(true)}
      style={styles.fill}
    />
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: color.surface.raised,
  },
  fallback: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: color.surface.raised,
  },
  initials: {
    color: color.accent.default,
    fontSize: INITIALS_SIZE,
    fontWeight: fontWeight.heavy,
    fontStyle: "italic",
  },
});
