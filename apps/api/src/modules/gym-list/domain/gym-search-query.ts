const MAX_TOKENS = 5;
const LIKE_SPECIAL_CHARACTERS = /[\\%_]/g;

/** `ILIKE` patterns of a search; wildcards typed by the user are escaped. */
export interface GymSearchPatterns {
  /** One "occurs anywhere" pattern per token; a gym must match all of them. */
  readonly tokens: readonly string[];
  /** "Starts with the first token", for the order of the results. */
  readonly namePrefix: string;
}

/** Backslash is the default escape character of `LIKE` in PostgreSQL. */
function escapeLike(token: string): string {
  return token.replace(LIKE_SPECIAL_CHARACTERS, String.raw`\$&`);
}

/** Splits a validated (trimmed, non-empty) query; words after the fifth are ignored. */
export function toSearchPatterns(query: string): GymSearchPatterns {
  const tokens = query.split(/\s+/u).slice(0, MAX_TOKENS).map(escapeLike);
  return {
    tokens: tokens.map((token) => `%${token}%`),
    namePrefix: `${tokens[0] ?? ""}%`,
  };
}
