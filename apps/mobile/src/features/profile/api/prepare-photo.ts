import { SaveFormat, manipulateAsync } from "expo-image-manipulator";
import type { PickedPhoto } from "./profile.api";

/** Longest edge sent to the API; the server stores at most 1600 px anyway. */
export const UPLOAD_MAX_EDGE_PX = 1600;
const UPLOAD_JPEG_QUALITY = 0.8;
const UPLOAD_FILE_NAME = "photo.jpg";
const UPLOAD_MIME_TYPE = "image/jpeg";

/** The parts of an expo-image-picker asset that matter here. */
export type PickerAsset = {
  readonly uri: string;
  readonly width: number;
  readonly height: number;
};

/**
 * Re-encodes a picked image as a small JPEG (HEIC, PNG and 12+ MP originals can
 * exceed the API's 8 MB limit or are not decodable there). The result is a fresh
 * local file, so the upload never depends on the picker's original format.
 */
export async function prepareUploadPhoto(
  asset: PickerAsset,
): Promise<PickedPhoto> {
  const resize =
    asset.width >= asset.height
      ? { width: Math.min(asset.width, UPLOAD_MAX_EDGE_PX) }
      : { height: Math.min(asset.height, UPLOAD_MAX_EDGE_PX) };
  const result = await manipulateAsync(asset.uri, [{ resize }], {
    compress: UPLOAD_JPEG_QUALITY,
    format: SaveFormat.JPEG,
  });
  return {
    uri: result.uri,
    fileName: UPLOAD_FILE_NAME,
    mimeType: UPLOAD_MIME_TYPE,
  };
}
