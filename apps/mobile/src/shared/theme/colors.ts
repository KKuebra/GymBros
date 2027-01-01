// Semantic colour tokens of docs/styleguide.md §2 (dark theme, the only theme)
// and of variant A, §12.1 (on-photo text, scrim, overlays, sport category dots).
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
  scrim: {
    zone: "rgba(0,0,0,0.93)",
    strong: "rgba(0,0,0,0.96)",
    text: "rgba(0,0,0,0.9)",
    fade: "rgba(0,0,0,0.55)",
    clear: "rgba(0,0,0,0)",
  },
  onPhoto: {
    text: "#FFFFFF",
    textSoft: "#E4E4E7",
    glass: "rgba(255,255,255,0.16)",
    glassBorder: "rgba(255,255,255,0.35)",
    button: "rgba(255,255,255,0.20)",
    buttonDark: "rgba(0,0,0,0.65)",
    dotOff: "rgba(255,255,255,0.4)",
  },
  level: { off: "rgba(255,255,255,0.30)" },
  cat: {
    kampf: "#FF5A5A",
    ausdauer: "#38BDF8",
    kraft: "#C4B5FD",
    func: "#FB923C",
    cali: "#4ADE80",
    fit: "#E5E7EB",
  },
  overlay: {
    tutorial: "rgba(0,0,0,0.86)",
    hint: "rgba(0,0,0,0.8)",
    dim: "rgba(0,0,0,0.65)",
  },
  tutorial: { nope: "rgba(255,255,255,0.12)", like: "rgba(255,230,0,0.2)" },
} as const;
