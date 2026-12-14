import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  createProfile,
  replacePhoto,
  updateDisplayName,
} from "../api/profile.api";
import type { Profile, ProfileResponse } from "../api/profile.api";
import { PROFILE_KEY } from "./useProfile";
import { usePhotoPicker } from "./usePhotoPicker";

/** Create (onboarding) or edit (name and optional new photo) the own profile. */
export function useProfileForm(
  existing: Profile | null | undefined,
  onSaved: () => void,
) {
  const queryClient = useQueryClient();
  const picker = usePhotoPicker();
  const [displayName, setDisplayName] = useState(existing?.displayName ?? "");

  const save = useMutation({
    mutationFn: async (): Promise<ProfileResponse> => {
      const name = displayName.trim();
      if (existing === null || existing === undefined)
        return createProfile(name, picker.photo);
      const renamed = await updateDisplayName(name);
      return picker.photo === undefined ? renamed : replacePhoto(picker.photo);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      await queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
      onSaved();
    },
  });

  return { displayName, setDisplayName, picker, save };
}
