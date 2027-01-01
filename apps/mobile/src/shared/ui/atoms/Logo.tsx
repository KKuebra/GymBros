import logo from "@assets/logo.jpeg";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet } from "react-native";

const LOGO_ASPECT_RATIO = 3 / 2;

type LogoProps = { readonly height?: number };

/** The original logo file (black background, wordmark, swooshes, tagline). */
export function Logo({ height = 140 }: LogoProps) {
  const { t } = useTranslation();
  return (
    <Image
      source={logo}
      accessibilityRole="image"
      accessibilityLabel={t("common.appName")}
      resizeMode="contain"
      style={[styles.logo, { height }]}
    />
  );
}

const styles = StyleSheet.create({
  logo: { aspectRatio: LOGO_ASPECT_RATIO, alignSelf: "center" },
});
