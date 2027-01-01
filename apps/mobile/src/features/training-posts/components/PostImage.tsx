import { Image } from "expo-image";
import { StyleSheet } from "react-native";
import { mediaSource } from "@/shared/api";
import { color } from "@/shared/theme";
import type { PostPhoto } from "../api/training-posts.api";

type PostImageProps = {
  readonly photo: PostPhoto;
  readonly label: string;
  readonly variant?: "thumb" | "full";
};

/** 4:5 training photo; served by the API with the bearer token only. */
export function PostImage({ photo, label, variant = "full" }: PostImageProps) {
  const path = variant === "full" ? photo.fullPath : photo.thumbPath;
  return (
    <Image
      source={mediaSource(path)}
      accessibilityLabel={label}
      contentFit="cover"
      style={styles.image}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    width: "100%",
    aspectRatio: 4 / 5,
    backgroundColor: color.surface.raised,
  },
});
