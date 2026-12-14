import type { ProfileResponse, UpdateDisplayNameRequest } from "@gymbro/shared";
import { apiRequest } from "@/shared/api";

export type { Profile, ProfileResponse } from "@gymbro/shared";

/** A picked image file as expo-image-picker reports it. */
export type PickedPhoto = {
  readonly uri: string;
  readonly mimeType: string;
  readonly fileName: string;
};

export function fetchProfile(): Promise<ProfileResponse> {
  return apiRequest("/me/profile");
}

/**
 * React Native's FormData uploads a `{ uri, name, type }` part straight from disk and sends
 * the file name; a Blob part would go out without one and the API would not see a file.
 */
export function appendPhoto(
  form: Pick<FormData, "append">,
  photo: PickedPhoto,
): void {
  const filePart = {
    uri: photo.uri,
    name: photo.fileName,
    type: photo.mimeType,
  };
  // The DOM typings only know Blob parts; React Native's runtime accepts this object.
  form.append("photo", filePart as unknown as Blob);
}

export function createProfile(
  displayName: string,
  photo: PickedPhoto | undefined,
): Promise<ProfileResponse> {
  const form = new FormData();
  form.append("displayName", displayName);
  if (photo !== undefined) appendPhoto(form, photo);
  return apiRequest("/me/profile", { method: "POST", body: form });
}

export function updateDisplayName(
  displayName: string,
): Promise<ProfileResponse> {
  const body: UpdateDisplayNameRequest = { displayName };
  return apiRequest("/me/profile", { method: "PATCH", body });
}

export function replacePhoto(photo: PickedPhoto): Promise<ProfileResponse> {
  const form = new FormData();
  appendPhoto(form, photo);
  return apiRequest("/me/profile/photo", { method: "PUT", body: form });
}
