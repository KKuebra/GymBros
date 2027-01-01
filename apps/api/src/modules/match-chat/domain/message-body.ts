import type { FieldError } from "@gymbro/shared";

export const MESSAGE_MAX_CODE_POINTS = 1000;
export const PREVIEW_MAX_CODE_POINTS = 120;

export function countCodePoints(text: string): number {
  return [...text].length;
}

/** Error of a (trimmed) message body, or `undefined` when it is valid. */
export function checkMessageBody(body: string): FieldError | undefined {
  const length = countCodePoints(body);
  if (length === 0) return { field: "body", code: "REQUIRED" };
  if (length > MESSAGE_MAX_CODE_POINTS)
    return { field: "body", code: "TOO_LONG" };
  return undefined;
}

/** First 120 code points of a body, for the matches list. */
export function toPreview(body: string): string {
  return [...body].slice(0, PREVIEW_MAX_CODE_POINTS).join("");
}
