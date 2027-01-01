import { convertFormDataAsync } from "expo/src/winter/fetch/convertFormData";
import { appendPhoto } from "../profile.api";

type ExpoFormDataModule = {
  installFormDataPatch: (formData: typeof FormData) => void;
};

// The app runs on React Native's FormData, patched by Expo, and the global fetch is
// expo/fetch, which serialises the body with convertFormDataAsync. jest-expo stubs the
// patch out, so the real one is installed on a real React Native FormData here.
const ReactNativeFormData = jest.requireActual<{ default: typeof FormData }>(
  "react-native/Libraries/Network/FormData",
).default;
jest
  .requireActual<ExpoFormDataModule>("expo/src/winter/FormData")
  .installFormDataPatch(ReactNativeFormData);

const PHOTO = {
  uri: "file:///cache/photo.jpg",
  mimeType: "image/jpeg",
  fileName: "photo.jpg",
} as const;

const JPEG_BYTES = "\xff\xd8\xff-jpeg";

describe("appendPhoto", () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(new Response(new Blob([JPEG_BYTES])));
    global.fetch = fetchMock;
  });

  it("produces a multipart body expo/fetch can send, with file name, type and bytes", async () => {
    const form = new ReactNativeFormData();

    await appendPhoto(form, PHOTO);
    const { body } = await convertFormDataAsync(form, "BOUNDARY");

    const text = new TextDecoder().decode(body);
    expect(text).toContain(
      'content-disposition: form-data; name="photo"; filename="photo.jpg"',
    );
    expect(text).toContain("content-type: image/jpeg");
    expect(text).toContain("-jpeg");
    expect(fetchMock).toHaveBeenCalledWith("file:///cache/photo.jpg");
  });

  it("fails with a photo error, not a network error, when the local file is gone", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }));

    await expect(
      appendPhoto(new ReactNativeFormData(), PHOTO),
    ).rejects.toMatchObject({ name: "PhotoFileError" });
  });
});
