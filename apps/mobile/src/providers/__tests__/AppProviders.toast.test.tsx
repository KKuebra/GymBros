// Tester test (GB-041): the real app providers must offer `useToast` to every
// route, with the safe area context that Expo Router provides (AC-15, Scope).
import { act, fireEvent, screen } from "@testing-library/react-native";
import { Slot } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { Pressable, Text } from "react-native";
import { useToast } from "@/shared/ui";
import { AppProviders } from "../AppProviders";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn().mockResolvedValue(null),
  setItemAsync: jest.fn().mockResolvedValue(undefined),
  deleteItemAsync: jest.fn().mockResolvedValue(undefined),
}));

function Layout() {
  return (
    <AppProviders>
      <Slot />
    </AppProviders>
  );
}

function Route() {
  const { show } = useToast();
  return (
    <Pressable onPress={() => show("Meldung gesendet.")}>
      <Text>Melden</Text>
    </Pressable>
  );
}

describe("AppProviders toast", () => {
  afterEach(() => jest.useRealTimers());

  it("AC-15 lets a route show a toast that disappears after 3,000 ms", async () => {
    await renderRouter({ _layout: Layout, index: Route });
    await screen.findByText("Melden");
    jest.useFakeTimers();

    await fireEvent.press(screen.getByText("Melden"));

    expect(screen.getByText("Meldung gesendet.")).toBeTruthy();
    await act(() => {
      jest.advanceTimersByTime(3000);
      return Promise.resolve();
    });
    expect(screen.queryByText("Meldung gesendet.")).toBeNull();
  });
});
