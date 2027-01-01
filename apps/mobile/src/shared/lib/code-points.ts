// Text length by Unicode code points (an emoji such as "💪" counts as 1).
// `Array.from` iterates by code point, so a surrogate pair is never split.

export function countCodePoints(text: string): number {
  return Array.from(text).length;
}

export function truncateCodePoints(text: string, max: number): string {
  const points = Array.from(text);
  return points.length <= max ? text : points.slice(0, max).join("");
}

/**
 * Limits the change from `previous` to `next` to `max` code points by cutting the
 * inserted part, so existing text after the cursor is not lost.
 */
export function limitInsertion(
  previous: string,
  next: string,
  max: number,
): string {
  const before = Array.from(previous);
  const after = Array.from(next);
  if (after.length <= max) return next;
  if (before.length > max) return truncateCodePoints(next, max);

  const prefix = commonPrefixLength(before, after);
  const suffix = commonPrefixLength(
    before.slice(prefix).reverse(),
    after.slice(prefix).reverse(),
  );
  const head = after.slice(0, prefix);
  const inserted = after.slice(prefix, after.length - suffix);
  const tail = after.slice(after.length - suffix);
  const room = max - prefix - suffix;
  return [...head, ...inserted.slice(0, room), ...tail].join("");
}

function commonPrefixLength(
  a: readonly string[],
  b: readonly string[],
): number {
  const firstDifference = a.findIndex((point, index) => point !== b[index]);
  return firstDifference === -1 ? a.length : firstDifference;
}
