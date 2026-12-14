import { apiRequest } from "@/shared/api";
import type { Photo } from "@/shared/api";

export type Profile = {
  readonly displayName: string;
  readonly photo: Photo | null;
};
export type ProfileResponse = { readonly profile: Profile | null };

/** A picked image file as expo-image-picker reports it. */
export type PickedPhoto = {
  readonly uri: string;
  readonly mimeType: string;
  readonly fileName: string;
};

export function fetchProfile(): Promise<ProfileResponse> {
  return apiRequest("/me/profile");
}

/** The picked file is read into a Blob so the typed FormData API can carry it. */
async function appendPhoto(form: FormData, photo: PickedPhoto): Promise<void> {
  const blob = await (await fetch(photo.uri)).blob();
  form.append("photo", blob, photo.fileName);
}

export async function createProfile(
  displayName: string,
  photo: PickedPhoto | undefined,
): Promise<ProfileResponse> {
  const form = new FormData();
  form.append("displayName", displayName);
  if (photo !== undefined) await appendPhoto(form, photo);
  return apiRequest("/me/profile", { method: "POST", body: form });
}

export function updateDisplayName(
  displayName: string,
): Promise<ProfileResponse> {
  return apiRequest("/me/profile", { method: "PATCH", body: { displayName } });
}

export async function replacePhoto(
  photo: PickedPhoto,
): Promise<ProfileResponse> {
  const form = new FormData();
  await appendPhoto(form, photo);
  return apiRequest("/me/profile/photo", { method: "PUT", body: form });
}
