// Type scale of docs/styleguide.md §6 and the variant A sizes of §12.1
// (all sizes scale with the system font size).
export const fontSize = {
  badge: 11,
  tab: 12,
  label: 13,
  caption: 14,
  gymLine: 15,
  body: 16,
  quote: 17,
  title3: 20,
  tutorial: 22,
  title2: 24,
  screenTitle: 30,
  stamp: 30,
  title1: 32,
  cardName: 36,
  matchTitle: 52,
} as const;

export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  heavy: "800",
  black: "900",
} as const;
