import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { Component } from "react";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { styleOf } from "@test/style-of";
import { size, space } from "@/shared/theme";
import {
  TOAST_DURATION_MS,
  ToastProvider,
  useToast,
} from "../organisms/ToastProvider";

jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

type CallerProps = {
  readonly text: string;
  readonly name: string;
  readonly aboveTabBar?: boolean;
};

function Caller({ text, name, aboveTabBar }: CallerProps) {
  const { show } = useToast();
  return (
    <View testID={`caller-${name}`}>
      <Pressable
        accessibilityRole="button"
        onPress={() => show(text, { aboveTabBar })}
      >
        <Text>{name}</Text>
      </Pressable>
    </View>
  );
}

type CatchErrorProps = {
  readonly children: ReactNode;
  readonly onError: (error: Error) => void;
};

/** Error boundary that reports the render error, so the test does not depend on act rethrowing. */
class CatchError extends Component<CatchErrorProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const FIRST = "Jonas blockiert.";
const SECOND = "Meldung gesendet.";

const renderWithProvider = () =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ToastProvider>
        <Caller text={FIRST} name="first" />
        <Caller text={SECOND} name="second" />
        <Caller text={FIRST} name="in a tab" aboveTabBar />
      </ToastProvider>
    </SafeAreaProvider>,
  );

/** Distance of the visible toast from the bottom of the screen. */
const toastBottom = () => {
  const anchor = screen.getByRole("alert").parent;
  return anchor && styleOf(anchor).bottom;
};

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
    return Promise.resolve();
  });

describe("Toast", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    // Restore spies first: they captured the fake timer functions.
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("AC-15 shows the text outside the caller and hides it after 3,000 ms", async () => {
    await renderWithProvider();

    await fireEvent.press(screen.getByText("first"));

    expect(screen.getByText(FIRST)).toBeTruthy();
    expect(within(screen.getByTestId("caller-first")).queryByText(FIRST)).toBeNull();
    await advance(2999);
    expect(screen.getByText(FIRST)).toBeTruthy();
    await advance(1);
    expect(screen.queryByText(FIRST)).toBeNull();
  });

  it("AC-15 keeps a very long text and still hides it after 3,000 ms", async () => {
    const long = "Jonas wurde blockiert und sieht dich nicht mehr. ".repeat(5);
    await render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <ToastProvider>
          <Caller text={long} name="long" />
        </ToastProvider>
      </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByText("long"));
    expect(screen.getByText(long).props.numberOfLines).toBeUndefined();
    await advance(3000);

    expect(screen.queryByText(long)).toBeNull();
  });

  it("AC-16 replaces the text and restarts the timer; only one toast is visible", async () => {
    await renderWithProvider();

    await fireEvent.press(screen.getByText("first"));
    await advance(2000);
    await fireEvent.press(screen.getByText("second"));

    expect(screen.queryByText(FIRST)).toBeNull();
    expect(screen.getByText(SECOND)).toBeTruthy();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    await advance(2000);
    expect(screen.getByText(SECOND)).toBeTruthy();
    await advance(1000);
    expect(screen.queryByText(SECOND)).toBeNull();
  });

  it("sits above the tab bar only when asked to", async () => {
    await renderWithProvider();

    await fireEvent.press(screen.getByText("first"));
    expect(toastBottom()).toBe(space[4]);
    await fireEvent.press(screen.getByText("in a tab"));

    expect(toastBottom()).toBe(size.tabBar.height + space[4]);
  });

  it("AC-17 clears the timer when the provider unmounts with a visible toast", async () => {
    const setTimer = jest.spyOn(global, "setTimeout");
    const view = await renderWithProvider();
    await fireEvent.press(screen.getByText("first"));
    const toastCall = setTimer.mock.calls.findIndex(
      (call) => call[1] === TOAST_DURATION_MS,
    );
    const toastTimer: unknown = setTimer.mock.results[toastCall]?.value;
    expect(toastTimer).toBeDefined();
    const clearTimer = jest.spyOn(global, "clearTimeout");

    // Works whether unmount is sync or async in this RNTL version.
    await Promise.resolve(view.unmount());

    expect(clearTimer).toHaveBeenCalledWith(toastTimer);
  });

  it("AC-18 useToast throws a clear error outside a ToastProvider", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    const onError = jest.fn();

    await render(
      <CatchError onError={onError}>
        <Caller text={FIRST} name="alone" />
      </CatchError>,
    );

    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "useToast must be used inside a ToastProvider.",
      }),
    );
  });
});
