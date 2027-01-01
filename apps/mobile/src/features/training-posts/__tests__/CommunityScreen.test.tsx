import { fireEvent, screen } from "@testing-library/react-native";
import { ApiError } from "@/shared/api";
import "@/shared/i18n";
import { answerApi } from "@test/api-answers";
import { renderWithProviders } from "@test/render-with-providers";
import { CommunityScreen } from "../screens/CommunityScreen";

const mockApiRequest = jest.fn();

jest.mock("@/shared/api", () => ({
  ...jest.requireActual<object>("@/shared/api"),
  apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown,
}));

const FEED = "GET /training-posts/feed";

describe("CommunityScreen", () => {
  it("AC-16 explains a failed load and retries", async () => {
    const offline = new ApiError({ status: 0, code: "NETWORK_ERROR" });
    mockApiRequest.mockImplementation(answerApi({ [FEED]: offline }));
    await renderWithProviders(<CommunityScreen />);
    expect(
      await screen.findByText("Die Beiträge konnten nicht geladen werden."),
    ).toBeTruthy();

    mockApiRequest.mockImplementation(
      answerApi({ [FEED]: { day: "2026-12-15", items: [] } }),
    );
    await fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(await screen.findByText("Foto aufnehmen")).toBeTruthy();
  });
});
