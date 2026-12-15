import { render, screen } from "@testing-library/react-native";
import "@/shared/i18n";
import { PhotoPicker } from "../components/PhotoPicker";

const noop = () => undefined;
const base = {
  stored: null,
  name: "Mia",
  denied: false,
  failed: false,
  onPick: noop,
};
const picked = {
  uri: "file:///cache/photo.jpg",
  fileName: "photo.jpg",
  mimeType: "image/jpeg",
};

describe("PhotoPicker", () => {
  it("shows the chosen photo from its local uri right away", async () => {
    await render(<PhotoPicker {...base} photo={picked} />);

    const preview = screen.getByLabelText("Vorschau des gewählten Fotos");
    expect(preview.props.source).toEqual({ uri: picked.uri });
    expect(screen.getByText("Foto ersetzen")).toBeTruthy();
  });

  it("offers to pick when there is neither a chosen nor a stored photo", async () => {
    await render(<PhotoPicker {...base} photo={undefined} />);

    expect(screen.queryByLabelText("Vorschau des gewählten Fotos")).toBeNull();
    expect(screen.getByText("Aus Galerie wählen")).toBeTruthy();
  });

  it("tells the user when the chosen file could not be processed", async () => {
    await render(<PhotoPicker {...base} photo={undefined} failed />);

    expect(screen.getByText(/nicht verarbeitet/)).toBeTruthy();
  });
});
