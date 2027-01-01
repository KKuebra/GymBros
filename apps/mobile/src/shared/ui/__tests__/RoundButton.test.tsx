import { fireEvent, render, screen } from "@testing-library/react-native";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { styleOf } from "@test/style-of";
import { size } from "@/shared/theme";
import { RoundButton } from "../atoms/RoundButton";

jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const LABEL = "Lass uns trainieren";

describe("RoundButton", () => {
  it("AC-19 shows the caption below the icon and one press on it calls onPress once", async () => {
    const onPress = jest.fn();
    await render(
      <RoundButton
        icon="checkmark"
        label={LABEL}
        caption={LABEL}
        variant="like"
        onPress={onPress}
      />,
    );

    expect(screen.getByText(LABEL)).toBeTruthy();
    expect(screen.getByTestId("icon-checkmark")).toBeTruthy();
    await fireEvent.press(screen.getByText(LABEL));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("AC-19 keeps icon and caption in one pressable and the circle at 68", async () => {
    const onPress = jest.fn();
    await render(
      <RoundButton
        icon="checkmark"
        label={LABEL}
        caption={LABEL}
        variant="like"
        onPress={onPress}
      />,
    );

    expect(screen.getAllByRole("button")).toHaveLength(1);
    await fireEvent.press(screen.getByTestId("icon-checkmark"));
    expect(onPress).toHaveBeenCalledTimes(1);
    const circle = screen.getByTestId("icon-checkmark").parent;
    expect(circle && styleOf(circle).width).toBe(size.btn.round.l);
  });

  it("lets a very long caption wrap (no line limit)", async () => {
    const long = "Lass uns zusammen trainieren und Spaß haben ".repeat(3);
    await render(
      <RoundButton
        icon="checkmark"
        label={long}
        caption={long}
        variant="like"
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText(long).props.numberOfLines).toBeUndefined();
  });

  it("AC-20 without caption renders the icon-only circle as before", async () => {
    const onPress = jest.fn();
    await render(
      <RoundButton icon="close" label="Überspringen" variant="nope" onPress={onPress} />,
    );

    const button = screen.getByRole("button", { name: "Überspringen" });
    expect(screen.queryByText("Überspringen")).toBeNull();
    expect(styleOf(button).width).toBe(size.btn.round.l);
    expect(styleOf(button).borderRadius).toBe(size.btn.round.l / 2);
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
