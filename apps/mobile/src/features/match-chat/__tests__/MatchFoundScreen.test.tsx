import { screen } from "@testing-library/react-native";
import type { SportId } from "@/shared/api";
import "@/shared/i18n";
import { answerApi } from "@test/api-answers";
import { renderWithProviders, settleQueries } from "@test/render-with-providers";
import { MatchFoundScreen } from "../screens/MatchFoundScreen";

const mockApiRequest = jest.fn();

jest.mock("@/shared/api", () => ({
  ...jest.requireActual<object>("@/shared/api"),
  apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown,
}));
jest.mock("expo-router", () => ({
  useRouter: () => ({}),
  useLocalSearchParams: () => ({ matchId: "m1" }),
}));

const levels = (sportIds: readonly SportId[]) =>
  sportIds.map((sportId) => ({ sportId, disciplineId: null, level: 2 }));

const matchWith = (sportIds: readonly SportId[]) => ({
  matchId: "m1",
  createdAt: "2026-12-15T10:00:00.000Z",
  status: "active",
  partner: {
    displayName: "Jonas",
    photo: null,
    gymName: "Wellpass",
    ratings: levels(sportIds),
    strengthText: null,
    seekingFocus: [],
    seekingText: null,
  },
});

const OWN_LEVELS = "GET /me/level-assessments";
const answers = {
  "GET /matches/m1": matchWith(["hyrox", "calisthenics", "crossfit"]),
  "GET /me/profile": { profile: null },
  [OWN_LEVELS]: { assessments: levels(["calisthenics", "hyrox"]) },
};

const SPORT_LINE = /Ihr trainiert beide/;

describe("MatchFoundScreen", () => {
  it("AC-7 shows the title and the sports both people train", async () => {
    mockApiRequest.mockImplementation(answerApi(answers));
    await renderWithProviders(<MatchFoundScreen />);

    expect(
      await screen.findByText("Ihr trainiert beide: HYROX, Calisthenics"),
    ).toBeTruthy();
    expect(screen.getByText("LET'S TRAIN!")).toBeTruthy();
  });

  it("AC-7 hides the line without a common sport", async () => {
    mockApiRequest.mockImplementation(
      answerApi({ ...answers, "GET /matches/m1": matchWith(["fitness"]) }),
    );
    const queryClient = await renderWithProviders(<MatchFoundScreen />);

    expect(await screen.findByText("LET'S TRAIN!")).toBeTruthy();
    await settleQueries(queryClient);
    expect(screen.queryByText(SPORT_LINE)).toBeNull();
  });

  it("AC-7 hides the line when the partner has no level answers", async () => {
    mockApiRequest.mockImplementation(
      answerApi({ ...answers, "GET /matches/m1": matchWith([]) }),
    );
    const queryClient = await renderWithProviders(<MatchFoundScreen />);

    expect(await screen.findByText("LET'S TRAIN!")).toBeTruthy();
    await settleQueries(queryClient);
    expect(screen.queryByText(SPORT_LINE)).toBeNull();
  });

  it("AC-7 hides the line when the own levels cannot be loaded", async () => {
    mockApiRequest.mockImplementation(
      answerApi({ ...answers, [OWN_LEVELS]: new Error("offline") }),
    );
    const queryClient = await renderWithProviders(<MatchFoundScreen />);

    expect(await screen.findByText("LET'S TRAIN!")).toBeTruthy();
    await settleQueries(queryClient);
    expect(screen.queryByText(SPORT_LINE)).toBeNull();
  });
});
