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

/** The picked file could not be read back from the device (e.g. the cache was cleared). */
export class PhotoFileError extends Error {
  constructor(status: number) {
    super(`Picked photo could not be read (status ${status})`);
    this.name = "PhotoFileError";
  }
}

async function readPhotoFile(photo: PickedPhoto): Promise<Blob> {
  const response = await fetch(photo.uri);
  if (!response.ok) throw new PhotoFileError(response.status);
  const file = await response.blob();
  // Pins the part's content type; a file response may not report one.
  return file.slice(0, file.size, photo.mimeType);
}

/**
 * Adds the photo as a Blob part with its file name. The global fetch is expo/fetch, which
 * builds the multipart body itself and only accepts strings and Blobs: React Native's
 * `{ uri, name, type }` file object makes it throw before any request is sent.
 */
export async function appendPhoto(
  form: Pick<FormData, "append">,
  photo: PickedPhoto,
): Promise<void> {
  form.append("photo", await readPhotoFile(photo), photo.fileName);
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
  const body: UpdateDisplayNameRequest = { displayName };
  return apiRequest("/me/profile", { method: "PATCH", body });
}

export async function replacePhoto(
  photo: PickedPhoto,
): Promise<ProfileResponse> {
  const form = new FormData();
  await appendPhoto(form, photo);
  return apiRequest("/me/profile/photo", { method: "PUT", body: form });
}
