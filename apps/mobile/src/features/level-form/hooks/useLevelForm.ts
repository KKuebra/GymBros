import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { Category, Level } from "@/shared/api";
import { fetchRatings, putRatings } from "../api/level-form.api";
import {
  hasAtLeastOneRating,
  ratingsFromSelection,
  selectionFromRatings,
} from "../model/selection";
import type { Selection } from "../model/selection";

export const RATINGS_KEY = ["level-ratings"] as const;

export function useRatings() {
  return useQuery({ queryKey: RATINGS_KEY, queryFn: fetchRatings });
}

export function useLevelForm(onSaved: () => void) {
  const queryClient = useQueryClient();
  const stored = useRatings();
  const [selection, setSelection] = useState<Selection>({});
  const [showRequired, setShowRequired] = useState(false);

  const storedRatings = stored.data?.ratings;
  useEffect(() => {
    // Pre-fill the form once with the stored levels (edit mode).
    if (storedRatings !== undefined)
      setSelection(selectionFromRatings(storedRatings));
  }, [storedRatings]);

  const save = useMutation({
    mutationFn: () => putRatings(ratingsFromSelection(selection)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      await queryClient.invalidateQueries({ queryKey: RATINGS_KEY });
      onSaved();
    },
  });

  const choose = (category: Category, level: Level | undefined) => {
    setShowRequired(false);
    setSelection((current) => ({ ...current, [category]: level }));
  };

  const submit = () =>
    hasAtLeastOneRating(selection) ? save.mutate() : setShowRequired(true);

  return { stored, selection, choose, submit, save, showRequired };
}
