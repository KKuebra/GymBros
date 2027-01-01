import type { DeckFilter, DeckFilterResponse } from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type { DeckFilter, DeckFilterResponse } from "@gymbro/shared";

export function fetchDeckFilter(): Promise<DeckFilterResponse> {
  return apiRequest("/me/deck-filter");
}

export function putDeckFilter(filter: DeckFilter): Promise<DeckFilterResponse> {
  return apiRequest("/me/deck-filter", { method: "PUT", body: filter });
}

export function deleteDeckFilter(): Promise<void> {
  return apiRequest("/me/deck-filter", { method: "DELETE" });
}
