// Tester tests (GB-041): the parts of the acceptance criteria that the component
// tests do not prove (required props, order, position, public exports).
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { styleOf } from "@test/style-of";
import * as ui from "@/shared/ui";
import { fontSize, space } from "@/shared/theme";

jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 34 },
};

type HostNode = {
  readonly props: Record<string, unknown>;
  readonly parent: HostNode | null;
  readonly children: readonly (HostNode | string)[];
};

/** Position of each node in the rendered tree (depth first). */
function renderOrder(nodes: readonly unknown[]): number[] {
  const all = screen.container.queryAll(() => true) as unknown[];
  return nodes.map((node) => all.indexOf(node));
}

describe("GB-041 acceptance criteria", () => {
  it("AC-1 requires the label prop of IconButton (checked by tsc in lint)", () => {
    // @ts-expect-error label is a required prop
    const element = <ui.IconButton icon="close" onPress={jest.fn()} />;

    expect(element).toBeTruthy();
  });

  it("AC-4 renders the visible label above the search input", async () => {
    await render(
      <ui.SearchField
        label="Studio suchen"
        clearLabel="Suche leeren"
        value=""
        onChangeText={jest.fn()}
      />,
    );

    const [label, input] = renderOrder([
      screen.getByText("Studio suchen"),
      screen.getByLabelText("Studio suchen"),
    ]);

    expect(label).toBeGreaterThanOrEqual(0);
    expect(label).toBeLessThan(input);
  });

  it("AC-19 renders the caption below the icon", async () => {
    await render(
      <ui.RoundButton
        icon="checkmark"
        label="Lass uns trainieren"
        caption="Lass uns trainieren"
        variant="like"
        onPress={jest.fn()}
      />,
    );

    const [icon, caption] = renderOrder([
      screen.getByTestId("icon-checkmark"),
      screen.getByText("Lass uns trainieren"),
    ]);

    expect(icon).toBeGreaterThanOrEqual(0);
    expect(icon).toBeLessThan(caption);
    const pressable = screen.getByRole("button") as unknown as HostNode;
    expect(styleOf(pressable).flexDirection).toBeUndefined();
  });

  it("AC-24 reserves the height of four text lines plus padding", async () => {
    await render(<ui.TextField label="Notiz" value="" multiline />);

    const style = styleOf(screen.getByLabelText("Notiz"));

    expect(style.lineHeight).toBeGreaterThanOrEqual(fontSize.body);
    expect(Number(style.minHeight)).toBeGreaterThanOrEqual(
      4 * Number(style.lineHeight) + 2 * space[3],
    );
  });

  it("AC-15 places the toast on top of the screen content, above the safe area", async () => {
    function Screen() {
      const { show } = ui.useToast();
      return (
        <Pressable onPress={() => show("Jonas blockiert.")}>
          <Text>Inhalt</Text>
        </Pressable>
      );
    }
    jest.useFakeTimers();
    await render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ui.ToastProvider>
          <Screen />
        </ui.ToastProvider>
      </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByText("Inhalt"));

    const toast = screen.getByRole("alert") as unknown as HostNode;
    const anchor = toast.parent;
    expect(anchor && styleOf(anchor).position).toBe("absolute");
    expect(anchor && styleOf(anchor).bottom).toBe(34 + space[4]);
    // Later siblings are drawn on top.
    const [content, overlay] = renderOrder([screen.getByText("Inhalt"), toast]);
    expect(content).toBeLessThan(overlay);
    await act(() => {
      jest.runOnlyPendingTimers();
      return Promise.resolve();
    });
    jest.useRealTimers();
  });

  it("exports the whole kit from the shared/ui index", () => {
    const names = [
      "IconButton",
      "StatusPill",
      "SearchField",
      "ListRow",
      "showActionSheet",
      "confirmAction",
      "ToastProvider",
      "useToast",
      "RoundButton",
      "CheckboxField",
      "TextField",
      "Button",
    ] as const;

    names.forEach((name) => expect(typeof ui[name]).toBe("function"));
  });
});
