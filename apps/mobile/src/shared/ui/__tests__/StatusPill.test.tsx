import { render, screen } from "@testing-library/react-native";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { styleOf } from "@test/style-of";
import { color } from "@/shared/theme";
import { StatusPill } from "../atoms/StatusPill";

jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const LABEL = "Wartet auf Freigabe";

describe("StatusPill", () => {
  it("AC-3 renders the label together with an icon and offers no press", async () => {
    await render(<StatusPill label={LABEL} tone="warning" />);

    expect(screen.getByText(LABEL)).toBeTruthy();
    expect(screen.getByTestId("icon-alert-circle-outline")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(LABEL).parent?.props.onPress).toBeUndefined();
  });

  it.each([
    ["neutral", color.text.primary],
    ["warning", color.status.warning],
    ["success", color.text.onAccent],
  ] as const)(
    "AC-3 tone %s changes the colour tokens only",
    async (tone, textColour) => {
      await render(<StatusPill label={LABEL} tone={tone} />);

      expect(styleOf(screen.getByText(LABEL)).color).toBe(textColour);
    },
  );

  it("AC-3 shows a given icon instead of the tone default", async () => {
    await render(<StatusPill label={LABEL} tone="success" icon="checkmark" />);

    expect(screen.getByTestId("icon-checkmark")).toBeTruthy();
  });

  it("lets a very long label wrap (no line limit, no fixed height)", async () => {
    const long = "Wartet auf Freigabe durch das Studio ".repeat(4);
    await render(<StatusPill label={long} tone="neutral" />);

    const text = screen.getByText(long);
    expect(text.props.numberOfLines).toBeUndefined();
    expect(styleOf(text.parent ?? text).height).toBeUndefined();
  });
});
