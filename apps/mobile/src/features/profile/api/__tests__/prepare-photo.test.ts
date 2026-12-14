import { manipulateAsync } from "expo-image-manipulator";
import { prepareUploadPhoto } from "../prepare-photo";

jest.mock("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg" },
  manipulateAsync: jest.fn(),
}));

const manipulate = jest.mocked(manipulateAsync);

describe("prepareUploadPhoto", () => {
  beforeEach(() => {
    manipulate.mockReset();
    manipulate.mockResolvedValue({
      uri: "file:///cache/out.jpg",
      width: 1600,
      height: 1600,
    });
  });

  it("returns the re-encoded file as a JPEG named photo.jpg, whatever the original was", async () => {
    const photo = await prepareUploadPhoto({
      uri: "file:///pick.heic",
      width: 4000,
      height: 4000,
    });

    expect(photo).toEqual({
      uri: "file:///cache/out.jpg",
      fileName: "photo.jpg",
      mimeType: "image/jpeg",
    });
  });

  it("shrinks a wide original to 1600 px and compresses to JPEG", async () => {
    await prepareUploadPhoto({
      uri: "file:///a.png",
      width: 8000,
      height: 6000,
    });

    expect(manipulate).toHaveBeenCalledWith(
      "file:///a.png",
      [{ resize: { width: 1600 } }],
      { compress: 0.8, format: "jpeg" },
    );
  });

  it("shrinks a tall original by its height", async () => {
    await prepareUploadPhoto({
      uri: "file:///a.png",
      width: 3000,
      height: 4000,
    });

    expect(manipulate.mock.calls[0]?.[1]).toEqual([
      { resize: { height: 1600 } },
    ]);
  });

  it("does not enlarge a small original", async () => {
    await prepareUploadPhoto({ uri: "file:///a.jpg", width: 800, height: 600 });

    expect(manipulate.mock.calls[0]?.[1]).toEqual([{ resize: { width: 800 } }]);
  });
});
