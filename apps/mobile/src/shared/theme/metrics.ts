// Spacing, radius and size tokens of docs/styleguide.md §7 and §12.1 (dp/pt).

export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 24,
  6: 32,
  7: 48,
  8: 64,
} as const;

export const radius = {
  s: 8,
  m: 12,
  l: 20,
  pill: 999,
  card: 16,
  tile: 14,
} as const;

/** Minimum touch target of every interactive element; round buttons and tab bar of variant A. */
export const size = {
  touch: { min: 48 },
  btn: { round: { l: 68, m: 48, s: 44 } },
  /** Without the safe area below it. */
  tabBar: { height: 66 },
} as const;

/** Motion tokens (§7): short and medium durations in ms. */
export const motion = { short: 150, medium: 250 } as const;
