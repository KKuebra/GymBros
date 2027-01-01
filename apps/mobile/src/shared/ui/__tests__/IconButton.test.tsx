import { fireEvent, render, screen } from "@testing-library/react-native";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { styleOf } from "@test/style-of";
import { IconButton } from "../atoms/IconButton";

jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const LABEL = "Mehr Aktionen";

describe("IconButton", () => {
  it("AC-1 calls onPress once and uses the label as accessible name", async () => {
    const onPress = jest.fn();
    await render(
      <IconButton icon="ellipsis-horizontal" label={LABEL} onPress={onPress} />,
    );

    await fireEvent.press(screen.getByLabelText(LABEL));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: LABEL })).toBeTruthy();
  });

  it.each(["plain", "glass"] as const)(
    "AC-2 renders the icon with a touch target of at least 44 x 44 (%s)",
    async (variant) => {
      await render(
        <IconButton
          icon="ellipsis-horizontal"
          label={LABEL}
          onPress={jest.fn()}
          variant={variant}
        />,
      );

      expect(screen.getByTestId("icon-ellipsis-horizontal")).toBeTruthy();
      const style = styleOf(screen.getByLabelText(LABEL));
      expect(style.minWidth).toBeGreaterThanOrEqual(44);
      expect(style.minHeight).toBeGreaterThanOrEqual(44);
    },
  );

  it("AC-2 ignores presses while disabled", async () => {
    const onPress = jest.fn();
    await render(
      <IconButton icon="close" label={LABEL} onPress={onPress} disabled />,
    );

    await fireEvent.press(screen.getByLabelText(LABEL));

    expect(onPress).not.toHaveBeenCalled();
  });

  it("calls onPress on every press of a rapid double press (no debounce)", async () => {
    const onPress = jest.fn();
    await render(<IconButton icon="close" label={LABEL} onPress={onPress} />);

    await fireEvent.press(screen.getByLabelText(LABEL));
    await fireEvent.press(screen.getByLabelText(LABEL));

    expect(onPress).toHaveBeenCalledTimes(2);
  });
});
