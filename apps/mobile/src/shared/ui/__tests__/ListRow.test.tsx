import { fireEvent, render, screen } from "@testing-library/react-native";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { styleOf } from "@test/style-of";
import { color } from "@/shared/theme";
import { ListRow } from "../molecules/ListRow";

jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const rowOf = (label: string) => {
  const text = screen.getByText(label);
  if (text.parent === null) throw new Error("Label has no row.");
  return text.parent;
};

describe("ListRow", () => {
  it("AC-7 shows the label and a chevron and calls onPress once", async () => {
    const onPress = jest.fn();
    await render(<ListRow label="Sprache" onPress={onPress} />);

    expect(screen.getByTestId("icon-chevron-forward")).toBeTruthy();
    await fireEvent.press(screen.getByText("Sprache"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("AC-8 shows the external marker instead of the chevron", async () => {
    await render(<ListRow label="Datenschutz" onPress={jest.fn()} external />);

    expect(screen.getByTestId("icon-open-outline")).toBeTruthy();
    expect(screen.queryByTestId("icon-chevron-forward")).toBeNull();
  });

  it("AC-8 danger row uses the error colour and a distinct container", async () => {
    await render(
      <>
        <ListRow label="Abmelden" onPress={jest.fn()} />
        <ListRow label="Konto löschen" onPress={jest.fn()} variant="danger" />
      </>,
    );

    expect(styleOf(screen.getByText("Konto löschen")).color).toBe(
      color.status.error,
    );
    expect(styleOf(rowOf("Konto löschen")).borderColor).toBe(color.status.error);
    expect(styleOf(rowOf("Abmelden")).borderColor).toBeUndefined();
    expect(screen.getAllByTestId("icon-chevron-forward")).toHaveLength(2);
  });

  it("AC-9 renders the value right-aligned before the chevron", async () => {
    await render(<ListRow label="Sprache" value="Deutsch" onPress={jest.fn()} />);

    const value = screen.getByText("Deutsch");
    expect(styleOf(value).textAlign).toBe("right");
    const children = rowOf("Sprache").children;
    const valueIndex = children.indexOf(value);
    const chevronIndex = children.indexOf(
      screen.getByTestId("icon-chevron-forward"),
    );
    expect(valueIndex).toBeGreaterThan(-1);
    expect(valueIndex).toBeLessThan(chevronIndex);
  });

  it("lets a very long label wrap and grow the row", async () => {
    const long = "Benachrichtigungen für neue Trainingsanfragen ".repeat(4);
    await render(<ListRow label={long} onPress={jest.fn()} />);

    expect(screen.getByText(long).props.numberOfLines).toBeUndefined();
    expect(styleOf(rowOf(long)).height).toBeUndefined();
  });

  it("calls onPress on every press of a rapid double press", async () => {
    const onPress = jest.fn();
    await render(<ListRow label="Sprache" onPress={onPress} />);

    await fireEvent.press(screen.getByText("Sprache"));
    await fireEvent.press(screen.getByText("Sprache"));

    expect(onPress).toHaveBeenCalledTimes(2);
  });
});
