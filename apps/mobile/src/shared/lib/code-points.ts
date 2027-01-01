// Text length by Unicode code points (an emoji such as "💪" counts as 1).
// `Array.from` iterates by code point, so a surrogate pair is never split.

export function countCodePoints(text: string): number {
  return Array.from(text).length;
}

export function truncateCodePoints(text: string, max: number): string {
  const points = Array.from(text);
  return points.length <= max ? text : points.slice(0, max).join("");
}
