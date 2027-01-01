import { fireEvent, render, screen } from "@testing-library/react-native";
import "@/shared/i18n";
import { ErrorView } from "../organisms/ErrorView";

const ERROR = new Error("offline");
const DEFAULT_TEXT = "Das hat nicht geklappt. Bitte versuche es noch einmal.";
const CUSTOM_TEXT = "Die Beiträge konnten nicht geladen werden.";

describe("ErrorView", () => {
  it("shows the text for the thrown error by default", async () => {
    await render(<ErrorView error={ERROR} onRetry={jest.fn()} />);

    expect(screen.getByText(DEFAULT_TEXT)).toBeTruthy();
  });

  it("shows a given message instead", async () => {
    await render(
      <ErrorView error={ERROR} message={CUSTOM_TEXT} onRetry={jest.fn()} />,
    );

    expect(screen.getByText(CUSTOM_TEXT)).toBeTruthy();
    expect(screen.queryByText(DEFAULT_TEXT)).toBeNull();
  });

  it("retries on press", async () => {
    const onRetry = jest.fn();
    await render(
      <ErrorView error={ERROR} message={CUSTOM_TEXT} onRetry={onRetry} />,
    );

    await fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
