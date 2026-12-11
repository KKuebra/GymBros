// Semantic colour tokens of docs/styleguide.md §2 (dark theme, the only theme).
// The only place in the app with colour values. A styleguide name maps to the
// object path; a name ending in a group (e.g. `color.accent`) maps to `.default`.
export const color = {
  bg: { default: "#000000" },
  surface: { default: "#121212", raised: "#1E1E1E" },
  text: {
    primary: "#FFFFFF",
    secondary: "#B3B3B3",
    onAccent: "#000000",
    disabled: "#6B6B6B",
  },
  accent: { default: "#FFE600", pressed: "#E6CF00" },
  focus: { default: "#FFE600" },
  border: { control: "#6B6B6B", strong: "#FFFFFF", decorative: "#2E2E2E" },
  status: { error: "#FF6B6B", success: "#4ADE80", warning: "#FF9F1C" },
} as const;
