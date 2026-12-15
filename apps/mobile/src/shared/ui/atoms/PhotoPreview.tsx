import { Image, StyleSheet } from "react-native";
import { color, radius } from "@/shared/theme";

const CIRCLE_SIZE = 160;

type PhotoPreviewProps = {
  /** Local file uri of the photo the user just picked or took. */
  readonly uri: string;
  readonly label: string;
  readonly shape: "circle" | "portrait";
};

/**
 * Shows a picked or taken photo straight from its local file. React Native's
 * own Image is used on purpose: a local file needs neither caching nor headers.
 */
export function PhotoPreview({ uri, label, shape }: PhotoPreviewProps) {
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={label}
      resizeMode="cover"
      style={shape === "circle" ? styles.circle : styles.portrait}
    />
  );
}

const styles = StyleSheet.create({
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    alignSelf: "center",
    backgroundColor: color.surface.raised,
  },
  portrait: {
    width: "100%",
    aspectRatio: 4 / 5,
    borderRadius: radius.l,
    backgroundColor: color.surface.raised,
  },
});
