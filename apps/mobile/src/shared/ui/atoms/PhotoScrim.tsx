import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { LayoutChangeEvent } from "react-native";
import { color } from "@/shared/theme";

type PhotoScrimProps = {
  readonly children: ReactNode;
  /** Height of the fade above the text zone: card and hero 96, tile 48, bar 24. */
  readonly variant: "card" | "hero" | "tile" | "bar";
};

const FADE_HEIGHT = { card: 96, hero: 96, tile: 48, bar: 24 } as const;

/**
 * Dark gradient at the bottom of a photo with the text block inside it
 * (styleguide §4 rule 6). The fade sits above the children; from the top of
 * the children down the gradient is at least 0.90 black, whatever the text
 * length or font scale, because the stops follow the measured height.
 */
export function PhotoScrim({ children, variant }: PhotoScrimProps) {
  const fade = FADE_HEIGHT[variant];
  const [height, setHeight] = useState(fade * 2);
  const onLayout = (event: LayoutChangeEvent) =>
    setHeight(event.nativeEvent.layout.height);
  const textTop = Math.min(fade / height, 1);
  return (
    <View style={[styles.anchor, { paddingTop: fade }]} onLayout={onLayout}>
      <LinearGradient
        pointerEvents="none"
        colors={[
          color.scrim.clear,
          color.scrim.fade,
          color.scrim.text,
          color.scrim.strong,
        ]}
        locations={[0, textTop * 0.6, textTop, 1]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: "absolute", left: 0, right: 0, bottom: 0 },
});
