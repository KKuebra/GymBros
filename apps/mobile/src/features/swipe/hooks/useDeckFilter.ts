import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteDeckFilter,
  fetchDeckFilter,
  putDeckFilter,
} from "../api/deck-filter.api";
import type { DeckFilter } from "../api/deck-filter.api";

export const DECK_FILTER_KEY = ["deck-filter"] as const;
const DECK_KEY = ["deck"] as const;

export function useDeckFilter() {
  return useQuery({ queryKey: DECK_FILTER_KEY, queryFn: fetchDeckFilter });
}

/** Saving or clearing the filter changes the deck, so the deck reloads. */
export function useSaveDeckFilter(onSaved: () => void) {
  const queryClient = useQueryClient();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: DECK_FILTER_KEY });
    await queryClient.invalidateQueries({ queryKey: DECK_KEY });
    onSaved();
  };
  const save = useMutation({
    mutationFn: (filter: DeckFilter) => putDeckFilter(filter),
    onSuccess: refresh,
  });
  const clear = useMutation({
    mutationFn: deleteDeckFilter,
    onSuccess: refresh,
  });
  return { save, clear };
}
