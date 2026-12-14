// Wire types of the REST contract (docs/features/*/design.md "API contract").
// Prototype copy: they move to @gymbro/shared once the API package exports them.

export type TokenPair = {
  readonly accessToken: string;
  readonly accessTokenExpiresAt: string;
  readonly refreshToken: string;
  readonly refreshTokenExpiresAt: string;
};

export type ProblemField = { readonly field: string; readonly code: string };

export type ProblemDetails = {
  readonly status: number;
  readonly code: string;
  readonly errors?: readonly ProblemField[];
};

export const CATEGORIES = [
  "bodybuilding",
  "boxing",
  "cardio",
  "strength",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const LEVELS = ["beginner", "intermediate", "pro"] as const;
export type Level = (typeof LEVELS)[number];

export type Rating = { readonly category: Category; readonly level: Level };

export type Photo = {
  readonly mediaId: string;
  readonly thumbPath: string;
  readonly fullPath: string;
};
