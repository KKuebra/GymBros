import { fireEvent, render, screen } from "@testing-library/react-native";
import { styleOf } from "@test/style-of";
import { color } from "@/shared/theme";
import { Button } from "../atoms/Button";

const LABEL = "Blockieren";

describe("Button", () => {
  it("AC-28 renders the destructive variant with the destructive fill and text tokens", async () => {
    await render(
      <Button label={LABEL} variant="destructive" onPress={jest.fn()} />,
    );

    expect(styleOf(screen.getByRole("button")).backgroundColor).toBe(
      color.status.error,
    );
    expect(styleOf(screen.getByText(LABEL)).color).toBe(color.text.onAccent);
  });

  it("AC-28 shows a busy indicator while loading and ignores presses", async () => {
    const onPress = jest.fn();
    await render(<Button label={LABEL} onPress={onPress} loading />);

    const button = screen.getByRole("button");
    expect(button.props.accessibilityState).toMatchObject({
      busy: true,
      disabled: true,
    });
    expect(screen.queryByText(LABEL)).toBeNull();
    // React Native's Jest setup renders the indicator as a host element named
    // after the component (or RCTActivityIndicatorView without that mock).
    const indicators = screen.container.queryAll((node) =>
      String(node.type).includes("ActivityIndicator"),
    );
    expect(indicators.length).toBeGreaterThan(0);
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
  });

  it.each([
    ["primary", color.accent.default, color.text.onAccent],
    ["secondary", undefined, color.text.primary],
    ["text", undefined, color.accent.default],
  ] as const)(
    "AC-28 keeps the %s variant as before",
    async (variant, fill, textColour) => {
      const onPress = jest.fn();
      await render(<Button label={LABEL} variant={variant} onPress={onPress} />);

      expect(styleOf(screen.getByRole("button")).backgroundColor).toBe(fill);
      expect(styleOf(screen.getByText(LABEL)).color).toBe(textColour);
      await fireEvent.press(screen.getByText(LABEL));
      expect(onPress).toHaveBeenCalledTimes(1);
    },
  );
});
