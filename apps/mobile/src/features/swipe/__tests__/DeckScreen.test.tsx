import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "@/shared/api";
import "@/shared/i18n";
import { answerApi } from "@test/api-answers";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { renderWithProviders, settleQueries } from "@test/render-with-providers";
import type { DeckCard, Decision } from "../api/swipe.api";
import { DeckScreen } from "../screens/DeckScreen";

const mockApiRequest = jest.fn();
const mockRouter = { push: jest.fn() };

jest.mock("@/shared/api", () => ({
  ...jest.requireActual<object>("@/shared/api"),
  apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown,
}));
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));
jest.mock("../model/tutorial-store", () => ({
  hasSeenTutorial: () => Promise.resolve(true),
}));
// Buttons and swipes end in the same `fling`; here it decides without the fly-out.
jest.mock("../hooks/useSwipeGesture", () => ({
  useSwipeGesture: (onDecide: (decision: Decision) => void) => ({
    fling: onDecide,
  }),
}));

const card = (userId: string, displayName: string): DeckCard => ({
  userId,
  displayName,
  gymName: "Wellpass",
  photo: null,
  ratings: [],
  goals: [],
  strengthText: null,
  seekingFocus: [],
  seekingText: null,
});

// More cards than the refill threshold, so a swipe does not reload the deck.
const deckStartingWith = (displayName: string) => ({
  items: [
    card("first", displayName),
    card("a", "Aylin"),
    card("m", "Mia"),
    card("t", "Tom"),
    card("l", "Lea"),
  ],
  emptyReason: null,
});

const DECK = "GET /deck?limit=10";
const answers = {
  [DECK]: deckStartingWith("Jonas"),
  "GET /me/deck-filter": { filter: null },
  "POST /swipes": { decision: "like", match: null },
};
const MATCH = {
  matchId: "m1",
  partner: { displayName: "Jonas", photo: null },
};

const buttonFor = (name: string) =>
  screen.findByLabelText(`${name}: Lass uns trainieren`);

describe("DeckScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApiRequest.mockImplementation(answerApi(answers));
  });

  it("AC-4 shows captions below the round buttons", async () => {
    await renderWithProviders(<DeckScreen />);

    expect(await screen.findByText("Lass uns trainieren")).toBeTruthy();
    expect(screen.getByText("Überspringen")).toBeTruthy();
  });

  it("AC-6 confirms a sent request and shows the next card", async () => {
    await renderWithProviders(<DeckScreen />);

    await fireEvent.press(await buttonFor("Jonas"));

    expect(
      await screen.findByText("Trainingsanfrage an Jonas geschickt."),
    ).toBeTruthy();
    expect(await buttonFor("Aylin")).toBeTruthy();
    expect(mockRouter.push).not.toHaveBeenCalled();
  });

  it("shows a name with curly braces literally in the toast", async () => {
    mockApiRequest.mockImplementation(
      answerApi({ ...answers, [DECK]: deckStartingWith("{{Jo}}") }),
    );
    await renderWithProviders(<DeckScreen />);

    await fireEvent.press(await buttonFor("{{Jo}}"));

    expect(
      await screen.findByText("Trainingsanfrage an {{Jo}} geschickt."),
    ).toBeTruthy();
  });

  it("AC-7 opens the match screen without a toast when Jonas asked first", async () => {
    mockApiRequest.mockImplementation(
      answerApi({
        ...answers,
        "POST /swipes": { decision: "like", match: MATCH },
      }),
    );
    await renderWithProviders(<DeckScreen />);

    await fireEvent.press(await buttonFor("Jonas"));

    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: "/match-found",
        params: { matchId: "m1" },
      }),
    );
    expect(screen.queryByText(/geschickt/)).toBeNull();
  });

  it("shows no toast after skipping", async () => {
    mockApiRequest.mockImplementation(
      answerApi({
        ...answers,
        "POST /swipes": { decision: "skip", match: null },
      }),
    );
    const queryClient = await renderWithProviders(<DeckScreen />);

    await fireEvent.press(await screen.findByLabelText("Jonas überspringen"));

    expect(await buttonFor("Aylin")).toBeTruthy();
    await settleQueries(queryClient);
    expect(screen.queryByText(/geschickt/)).toBeNull();
  });

  it("AC-8 explains a failed load and retries", async () => {
    const offline = new ApiError({ status: 0, code: "NETWORK_ERROR" });
    mockApiRequest.mockImplementation(
      answerApi({ ...answers, [DECK]: offline }),
    );
    await renderWithProviders(<DeckScreen />);
    expect(
      await screen.findByText(
        "Der Stapel konnte nicht geladen werden. Prüfe deine Verbindung.",
      ),
    ).toBeTruthy();

    mockApiRequest.mockImplementation(answerApi(answers));
    await fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(await buttonFor("Jonas")).toBeTruthy();
  });
});
