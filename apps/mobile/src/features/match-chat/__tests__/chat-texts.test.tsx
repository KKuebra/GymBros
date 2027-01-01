import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "@/shared/api";
import "@/shared/i18n";
import { pressDialogButton, recordDialogs } from "@test/alert-dialog";
import { answerApi } from "@test/api-answers";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { renderWithProviders } from "@test/render-with-providers";
import { ChatScreen } from "../screens/ChatScreen";
import { MatchesScreen } from "../screens/MatchesScreen";

const mockApiRequest = jest.fn();
const mockRouter = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };

jest.mock("@/shared/api", () => ({
  ...jest.requireActual<object>("@/shared/api"),
  apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown,
}));
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ matchId: "m1" }),
}));
jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const CREATED_AT = "2026-12-15T10:00:00.000Z";
const LIST = "GET /matches?limit=50";

const NEW_PARTNER = {
  matchId: "m1",
  createdAt: CREATED_AT,
  lastActivityAt: CREATED_AT,
  status: "active",
  partner: { displayName: "Jonas", photo: null },
  lastMessage: null,
  unreadCount: 0,
};

const emptyChat = {
  "GET /matches/m1": {
    matchId: "m1",
    createdAt: CREATED_AT,
    status: "active",
    partner: {
      displayName: "Jonas",
      photo: null,
      gymName: "Wellpass",
      ratings: [],
      strengthText: null,
      seekingFocus: [],
      seekingText: null,
    },
  },
  "GET /matches/m1/messages?limit=30": { items: [], nextCursor: null },
  "DELETE /matches/m1": undefined,
};

beforeEach(() => {
  jest.clearAllMocks();
});
afterEach(() => {
  jest.restoreAllMocks();
});

describe("chat list", () => {
  it("AC-17 marks a partner without messages as new", async () => {
    mockApiRequest.mockImplementation(
      answerApi({ [LIST]: { items: [NEW_PARTNER], nextCursor: null } }),
    );
    await renderWithProviders(<MatchesScreen />);

    expect(await screen.findByText("Neuer Trainingspartner")).toBeTruthy();
  });

  it("AC-17 leads to the deck when there is no partner yet", async () => {
    mockApiRequest.mockImplementation(
      answerApi({ [LIST]: { items: [], nextCursor: null } }),
    );
    await renderWithProviders(<MatchesScreen />);
    expect(
      await screen.findByText(
        "Noch keine Trainingspartner. Schick Anfragen und finde jemanden zum Trainieren.",
      ),
    ).toBeTruthy();

    await fireEvent.press(screen.getByText("Zum Swipen"));

    expect(mockRouter.navigate).toHaveBeenCalledWith("/swipe");
  });
});

describe("chat", () => {
  it("AC-18 suggests the first training in an empty chat", async () => {
    mockApiRequest.mockImplementation(answerApi(emptyChat));
    await renderWithProviders(<ChatScreen />);

    expect(await screen.findByText("Plant euer erstes Training.")).toBeTruthy();
  });

  it("AC-18 ends the partnership after a confirmation", async () => {
    const dialogs = recordDialogs();
    mockApiRequest.mockImplementation(answerApi(emptyChat));
    await renderWithProviders(<ChatScreen />);

    await fireEvent.press(await screen.findByText("Partnerschaft beenden"));
    expect(dialogs[0].message).toBe(
      "Partnerschaft beenden? Der Chat wird für euch beide gelöscht.",
    );
    await pressDialogButton(dialogs[0], "Ja, beenden");

    await waitFor(() => expect(mockRouter.back).toHaveBeenCalledTimes(1));
    expect(mockApiRequest).toHaveBeenCalledWith("/matches/m1", {
      method: "DELETE",
    });
  });

  it("AC-19 says that a deleted chat is gone", async () => {
    const gone = new ApiError({ status: 404, code: "NOT_FOUND" });
    mockApiRequest.mockImplementation(
      answerApi({ ...emptyChat, "GET /matches/m1": gone }),
    );
    await renderWithProviders(<ChatScreen />);

    expect(
      await screen.findByText("Dieser Chat ist nicht mehr verfügbar."),
    ).toBeTruthy();
  });
});
