import { fireEvent, render, screen } from "@testing-library/react-native";
import "@/shared/i18n";
import { markTutorialSeen } from "../model/tutorial-store";
import { SwipeTutorial } from "../components/SwipeTutorial";

const mockSeen = jest.fn();
jest.mock("../model/tutorial-store", () => ({
  hasSeenTutorial: () => Promise.resolve(mockSeen() as boolean),
  markTutorialSeen: jest.fn(() => Promise.resolve()),
}));

const renderTutorial = () => render(<SwipeTutorial />);

describe("SwipeTutorial", () => {
  it("explains the gestures on first use and stores the dismissal", async () => {
    mockSeen.mockReturnValue(false);
    await renderTutorial();

    expect(await screen.findByText(/Will mit dir trainieren/)).toBeTruthy();
    expect(screen.getByText(/Nein danke/)).toBeTruthy();

    await fireEvent.press(screen.getByText("Verstanden"));

    expect(markTutorialSeen).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Verstanden")).toBeNull();
  });

  it("stays hidden once it was dismissed before", async () => {
    mockSeen.mockReturnValue(true);
    await renderTutorial();

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(screen.queryByText("Verstanden")).toBeNull();
  });
});
