import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import "@/shared/i18n";
import { markTutorialSeen } from "../model/tutorial-store";
import { SwipeTutorial } from "../components/SwipeTutorial";

const mockSeen = jest.fn();
jest.mock("../model/tutorial-store", () => ({
  hasSeenTutorial: () => Promise.resolve(mockSeen() as boolean),
  markTutorialSeen: jest.fn(() => Promise.resolve()),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const renderTutorial = () =>
  render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SwipeTutorial />
    </SafeAreaProvider>,
  );

// The first render of the modal with its looping animation exceeded Jest's
// default 5 s under the parallel Docker run (GB-041 validation); the
// assertions are unchanged.
const FIRST_RENDER_TIMEOUT_MS = 15_000;

describe("SwipeTutorial", () => {
  it("explains the gestures on first use and stores the dismissal", async () => {
    mockSeen.mockReturnValue(false);
    await renderTutorial();

    expect(
      await screen.findByText(/Nach rechts wischen: Du willst/),
    ).toBeTruthy();
    expect(screen.getByText("Lass uns trainieren")).toBeTruthy();
    expect(screen.getByText("NOPE")).toBeTruthy();
    expect(screen.getByText(/Nach links wischen: nächste Person/)).toBeTruthy();
    expect(
      screen.getByText("Nach unten scrollen: ganzes Profil ansehen"),
    ).toBeTruthy();

    await fireEvent.press(screen.getByText("Verstanden"));

    expect(markTutorialSeen).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Verstanden")).toBeNull();
  }, FIRST_RENDER_TIMEOUT_MS);

  it("stays hidden once it was dismissed before", async () => {
    mockSeen.mockReturnValue(true);
    await renderTutorial();

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(screen.queryByText("Verstanden")).toBeNull();
  });
});
