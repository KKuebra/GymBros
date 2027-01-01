// GB-042 with the real swipe gesture: the drag and the buttons end in the same decision.
import { act, fireEvent, screen } from "@testing-library/react-native";
import { PanResponder } from "react-native";
import type { PanResponderCallbacks } from "react-native";
import { ApiError } from "@/shared/api";
import "@/shared/i18n";
import { answerApi } from "@test/api-answers";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { renderWithProviders, settleQueries } from "@test/render-with-providers";
import type { DeckCard } from "../api/swipe.api";
import { DeckScreen } from "../screens/DeckScreen";

const mockApiRequest = jest.fn();

jest.mock("@/shared/api", () => ({
  ...jest.requireActual<object>("@/shared/api"),
  apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown,
}));
jest.mock("expo-router", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));
jest.mock("../model/tutorial-store", () => ({
  hasSeenTutorial: () => Promise.resolve(true),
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

const buttonFor = (name: string) =>
  screen.findByLabelText(`${name}: Lass uns trainieren`);

const swipePosts = (): unknown[] =>
  mockApiRequest.mock.calls.filter(([path]) => path === "/swipes");

let pan: PanResponderCallbacks | undefined;

/** Lifts the finger after a horizontal drag of `dx` on the top card. */
const releaseDrag = (dx: number) =>
  act(() => {
    pan?.onPanResponderRelease?.({} as never, { dx } as never);
    return Promise.resolve();
  });

describe("DeckScreen swipe gesture", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApiRequest.mockImplementation(answerApi(answers));
    const create = PanResponder.create.bind(PanResponder);
    jest.spyOn(PanResponder, "create").mockImplementation((config) => {
      pan = config;
      return create(config);
    });
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("AC-6 sends the request and confirms it after a swipe to the right", async () => {
    await renderWithProviders(<DeckScreen />);
    await buttonFor("Jonas");

    await releaseDrag(200);

    expect(
      await screen.findByText("Trainingsanfrage an Jonas geschickt."),
    ).toBeTruthy();
    expect(await buttonFor("Aylin")).toBeTruthy();
    expect(swipePosts()).toHaveLength(1);
  });

  it("AC-6 shows no toast after a swipe to the left", async () => {
    mockApiRequest.mockImplementation(
      answerApi({
        ...answers,
        "POST /swipes": { decision: "skip", match: null },
      }),
    );
    const queryClient = await renderWithProviders(<DeckScreen />);
    await buttonFor("Jonas");

    await releaseDrag(-200);

    expect(await buttonFor("Aylin")).toBeTruthy();
    await settleQueries(queryClient);
    expect(screen.queryByText(/geschickt/)).toBeNull();
  });

  it("sends one request for a double tap", async () => {
    const queryClient = await renderWithProviders(<DeckScreen />);
    const button = await buttonFor("Jonas");

    await fireEvent.press(button);
    await fireEvent.press(button);

    expect(await buttonFor("Aylin")).toBeTruthy();
    await settleQueries(queryClient);
    expect(swipePosts()).toHaveLength(1);
  });

  it("claims no sent request when sending fails offline", async () => {
    mockApiRequest.mockImplementation(
      answerApi({
        ...answers,
        "POST /swipes": new ApiError({ status: 0, code: "NETWORK_ERROR" }),
      }),
    );
    const queryClient = await renderWithProviders(<DeckScreen />);

    await fireEvent.press(await buttonFor("Jonas"));

    // The deck is loaded again, so Jonas is back next to the error text.
    expect(
      await screen.findByText(/Keine Verbindung zum Server/),
    ).toBeTruthy();
    await settleQueries(queryClient);
    expect(await buttonFor("Jonas")).toBeTruthy();
    expect(screen.queryByText(/geschickt/)).toBeNull();
  });

  it("AC-4 puts the skip caption left of the request caption", async () => {
    await renderWithProviders(<DeckScreen />);
    await buttonFor("Jonas");

    const captions = screen.getAllByText(
      /^(Überspringen|Lass uns trainieren)$/,
    );

    expect(captions.map(({ props }) => props.children as string)).toEqual([
      "Überspringen",
      "Lass uns trainieren",
    ]);
  });

  it("shows a long name in full in the toast, without a line limit", async () => {
    const longName = "Maximiliane-Friederike Öztürk-Schönhäuser";
    mockApiRequest.mockImplementation(
      answerApi({ ...answers, [DECK]: deckStartingWith(longName) }),
    );
    await renderWithProviders(<DeckScreen />);

    await fireEvent.press(await buttonFor(longName));

    const toast = await screen.findByText(
      `Trainingsanfrage an ${longName} geschickt.`,
    );
    expect(toast.props.numberOfLines).toBeUndefined();
  });
});
