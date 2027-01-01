import { createHash } from "node:crypto";

/**
 * Stable, neutral deck order per viewer: sha256(viewerId:candidateId).
 * Differs between viewers, does not change on reload, ignores level or activity.
 */
export function deckOrderKey(viewerId: string, candidateId: string): string {
  return createHash("sha256")
    .update(`${viewerId}:${candidateId}`)
    .digest("hex");
}

/** Candidates in deck order (ascending key). */
export function orderForDeck(
  viewerId: string,
  candidateIds: readonly string[],
): string[] {
  return candidateIds
    .map((id) => ({ id, key: deckOrderKey(viewerId, id) }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((entry) => entry.id);
}
