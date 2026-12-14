// Spacing, radius and size tokens of docs/styleguide.md §7 (dp/pt).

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

export const radius = { s: 8, m: 12, l: 20, pill: 999 } as const;

/** Minimum touch target of every interactive element. */
export const size = { touch: { min: 48 } } as const;
