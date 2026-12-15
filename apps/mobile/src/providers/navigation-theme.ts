import { DarkTheme } from "expo-router";
import type { Theme } from "expo-router";
import { color } from "@/shared/theme";

/**
 * Navigation theme built from the styleguide tokens. Without it the navigators
 * fall back to the light default (white scenes, headers, tab bar), so every
 * screen without its own background turned white.
 */
export const navigationTheme: Theme = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: color.accent.default,
    background: color.bg.default,
    card: color.surface.raised,
    text: color.text.primary,
    border: color.border.decorative,
    notification: color.accent.default,
  },
};
