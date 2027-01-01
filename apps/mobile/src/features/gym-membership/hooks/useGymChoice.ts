import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { putMembership } from "../api/gym-membership.api";
import { MEMBERSHIP_KEY, useMembership } from "./useMembership";

export function useGymChoice(onSaved: () => void) {
  const queryClient = useQueryClient();
  const membership = useMembership();
  const [gymId, setGymId] = useState<string | undefined>();
  const [hasWellpass, setHasWellpass] = useState(false);

  const saved = membership.data?.membership;
  useEffect(() => {
    // Pre-select the stored choice once (edit mode); a later edit is not overwritten.
    if (saved === undefined || saved === null) return;
    setGymId((current) => current ?? saved.gym?.id);
    setHasWellpass(saved.hasWellpass);
  }, [saved]);

  const save = useMutation({
    mutationFn: () =>
      putMembership({
        hasWellpass,
        ...(hasWellpass || gymId === undefined ? {} : { gymId }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      await queryClient.invalidateQueries({ queryKey: MEMBERSHIP_KEY });
      onSaved();
    },
  });

  return {
    membership,
    gymId,
    setGymId,
    hasWellpass,
    setHasWellpass,
    save,
  };
}
