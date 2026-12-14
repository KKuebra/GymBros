import { appendPhoto } from "../profile.api";

describe("appendPhoto", () => {
  it("adds a native file part with name and type so the API receives a file", () => {
    const append = jest.fn();

    appendPhoto(
      { append },
      {
        uri: "file:///tmp/pick.jpg",
        mimeType: "image/jpeg",
        fileName: "pick.jpg",
      },
    );

    expect(append).toHaveBeenCalledWith("photo", {
      uri: "file:///tmp/pick.jpg",
      name: "pick.jpg",
      type: "image/jpeg",
    });
  });
});
