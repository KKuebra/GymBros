import { POST_REQUIRED_CODE } from "@gymbro/shared";
import { ApiError } from "@/shared/api";

/** The server keeps others' posts back until you posted today. */
export function isFeedLocked(error: unknown): boolean {
  return error instanceof ApiError && error.code === POST_REQUIRED_CODE;
}
