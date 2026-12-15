import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createProfile, replacePhoto, updateProfile } from "../api/profile.api";
import type { Profile, ProfileResponse } from "../api/profile.api";
import {
  draftFromProfile,
  hasDraftContent,
  patchFromDraft,
} from "../model/profile-details";
import { PROFILE_KEY } from "./useProfile";
import { usePhotoPicker } from "./usePhotoPicker";

/** Create (onboarding) or edit (name, optional new photo, optional texts) the own profile. */
export function useProfileForm(
  existing: Profile | null | undefined,
  onSaved: () => void,
) {
  const queryClient = useQueryClient();
  const picker = usePhotoPicker();
  const [displayName, setDisplayName] = useState(existing?.displayName ?? "");
  const [details, setDetails] = useState(() => draftFromProfile(existing));

  const save = useMutation({
    mutationFn: async (): Promise<ProfileResponse> => {
      const name = displayName.trim();
      if (existing === null || existing === undefined) {
        const created = await createProfile(name, picker.photo);
        return hasDraftContent(details)
          ? updateProfile(patchFromDraft(details))
          : created;
      }
      const updated = await updateProfile({
        displayName: name,
        ...patchFromDraft(details),
      });
      return picker.photo === undefined ? updated : replacePhoto(picker.photo);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      await queryClient.invalidateQueries({ queryKey: PROFILE_KEY });
      onSaved();
    },
  });

  return { displayName, setDisplayName, details, setDetails, picker, save };
}
