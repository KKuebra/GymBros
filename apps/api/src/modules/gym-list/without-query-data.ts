import { DomainError } from "../../common/problem/domain-error";

const SAFE_CODE = /^\w{1,20}$/;

function codeOf(error: unknown): string {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return "-";
  }
  const { code } = error;
  return typeof code === "string" && SAFE_CODE.test(code) ? code : "-";
}

/** Deliberately without the original message or `cause`: both can repeat user text. */
function toSafeError(error: unknown): Error {
  if (error instanceof DomainError) return error;
  const name = error instanceof Error ? error.name : typeof error;
  return new Error(`gym_query_failed name=${name} code=${codeOf(error)}`);
}

/**
 * Runs a database operation whose arguments contain user text (search text, gym
 * names). Prisma and driver messages can repeat those arguments, and the global
 * filter logs the stack of every 500, so only the error name and code survive.
 */
export async function withoutQueryData<T>(
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw toSafeError(error);
  }
}
