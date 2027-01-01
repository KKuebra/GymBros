import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "@/shared/api";
import "@/shared/i18n";
import { pressDialogButton, recordDialogs } from "@test/alert-dialog";
import { answerApi } from "@test/api-answers";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { renderWithProviders } from "@test/render-with-providers";
import { LikesScreen } from "../screens/LikesScreen";

const mockApiRequest = jest.fn();
const mockRouter = { push: jest.fn(), navigate: jest.fn() };

jest.mock("@/shared/api", () => ({
  ...jest.requireActual<object>("@/shared/api"),
  apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown,
}));
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const JONAS = {
  userId: "j",
  displayName: "Jonas",
  gymName: "Wellpass",
  photo: null,
  ratings: [],
  goals: [],
  strengthText: null,
  seekingFocus: [],
  seekingText: null,
  likedAt: "2026-12-15T10:00:00.000Z",
};
const UNANSWERED = { ...JONAS, matched: false, matchId: null };
const ACCEPTED = { ...JONAS, matched: true, matchId: "m1" };

const RECEIVED = "GET /me/likes-received";
const SENT = "GET /me/likes";
const WITHDRAW = "DELETE /me/likes/j";
const NOTHING = { [RECEIVED]: { items: [] }, [SENT]: { items: [] } };

const OFFLINE = new ApiError({ status: 0, code: "NETWORK_ERROR" });
const LOAD_ERROR =
  "Die Anfragen konnten nicht geladen werden. Prüfe deine Verbindung.";
const EMPTY_RECEIVED = "Gerade wartet keine Anfrage auf dich.";
const EMPTY_SENT = "Du hast keine offene Anfrage.";
const WITHDRAWN = "Anfrage zurückgezogen.";

const answerWith = (answers: Record<string, unknown>) =>
  mockApiRequest.mockImplementation(answerApi({ ...NOTHING, ...answers }));

const openSent = async () => {
  await renderWithProviders(<LikesScreen />);
  await fireEvent.press(screen.getByText("Gesendet"));
};

describe("LikesScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    answerWith({});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("AC-9 is titled Anfragen with the segments Erhalten and Gesendet", async () => {
    await renderWithProviders(<LikesScreen />);

    expect(screen.getByText("Anfragen")).toBeTruthy();
    expect(screen.getByText("Erhalten")).toBeTruthy();
    expect(screen.getByText("Gesendet")).toBeTruthy();
  });

  it("AC-12 explains both empty segments", async () => {
    await renderWithProviders(<LikesScreen />);
    expect(await screen.findByText(EMPTY_RECEIVED)).toBeTruthy();

    await fireEvent.press(screen.getByText("Gesendet"));

    expect(await screen.findByText(EMPTY_SENT)).toBeTruthy();
  });

  it("AC-11 opens the match screen after Zusagen", async () => {
    const match = {
      matchId: "m1",
      partner: { displayName: "Jonas", photo: null },
    };
    answerWith({
      [RECEIVED]: { items: [JONAS] },
      "POST /swipes": { decision: "like", match },
    });
    await renderWithProviders(<LikesScreen />);

    await fireEvent.press(await screen.findByText("Zusagen"));

    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith({
        pathname: "/match-found",
        params: { matchId: "m1" },
      }),
    );
  });

  it("AC-11 hides the request after Nicht jetzt", async () => {
    answerWith({ [RECEIVED]: { items: [JONAS] } });
    await renderWithProviders(<LikesScreen />);
    const notNow = await screen.findByText("Nicht jetzt");

    answerWith({ "POST /swipes": { decision: "skip", match: null } });
    await fireEvent.press(notNow);

    expect(await screen.findByText(EMPTY_RECEIVED)).toBeTruthy();
  });

  it("AC-14 asks before an unanswered request is withdrawn", async () => {
    const dialogs = recordDialogs();
    answerWith({ [SENT]: { items: [UNANSWERED] } });
    await openSent();

    await fireEvent.press(await screen.findByText("Anfrage zurückziehen"));

    expect(dialogs[0].title).toBe("Anfrage zurückziehen?");
    expect(dialogs[0].message).toBe(
      "Jonas kann danach wieder in deinem Swipe-Stapel auftauchen.",
    );
    expect(dialogs[0].buttons.map(({ text }) => text)).toEqual([
      "Abbrechen",
      "Zurückziehen",
    ]);
  });

  it("AC-14 warns that an accepted request ends the partnership", async () => {
    const dialogs = recordDialogs();
    answerWith({ [SENT]: { items: [ACCEPTED] } });
    await openSent();

    await fireEvent.press(await screen.findByText("Anfrage zurückziehen"));

    expect(dialogs[0].message).toBe(
      "Ihr seid dann keine Trainingspartner mehr. Der Chat mit Jonas wird gelöscht. Ihr seht euch danach nicht mehr im Swipe-Stapel.",
    );
  });

  it("AC-14 keeps the request after Abbrechen", async () => {
    const dialogs = recordDialogs();
    answerWith({ [SENT]: { items: [UNANSWERED] } });
    await openSent();
    await fireEvent.press(await screen.findByText("Anfrage zurückziehen"));

    await pressDialogButton(dialogs[0], "Abbrechen");

    expect(mockApiRequest).not.toHaveBeenCalledWith("/me/likes/j", {
      method: "DELETE",
    });
    expect(screen.queryByText(WITHDRAWN)).toBeNull();
  });

  it("AC-15 withdraws after the confirmation and says so", async () => {
    const dialogs = recordDialogs();
    answerWith({ [SENT]: { items: [UNANSWERED] } });
    await openSent();
    await fireEvent.press(await screen.findByText("Anfrage zurückziehen"));

    answerWith({ [WITHDRAW]: undefined });
    await pressDialogButton(dialogs[0], "Zurückziehen");

    expect(await screen.findByText(WITHDRAWN)).toBeTruthy();
    expect(await screen.findByText(EMPTY_SENT)).toBeTruthy();
  });

  it("AC-15 shows the error and no toast when withdrawing fails", async () => {
    const dialogs = recordDialogs();
    answerWith({
      [SENT]: { items: [UNANSWERED] },
      [WITHDRAW]: new ApiError({ status: 500, code: "UNKNOWN" }),
    });
    await openSent();
    await fireEvent.press(await screen.findByText("Anfrage zurückziehen"));

    await pressDialogButton(dialogs[0], "Zurückziehen");

    expect(await screen.findByText(/Das hat nicht geklappt/)).toBeTruthy();
    expect(screen.queryByText(WITHDRAWN)).toBeNull();
  });

  it("AC-16 explains failed received requests and retries", async () => {
    answerWith({ [RECEIVED]: OFFLINE });
    await renderWithProviders(<LikesScreen />);
    expect(await screen.findByText(LOAD_ERROR)).toBeTruthy();

    answerWith({});
    await fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(await screen.findByText(EMPTY_RECEIVED)).toBeTruthy();
  });

  it("AC-16 explains failed sent requests and retries", async () => {
    answerWith({ [SENT]: OFFLINE });
    await openSent();
    expect(await screen.findByText(LOAD_ERROR)).toBeTruthy();

    answerWith({});
    await fireEvent.press(screen.getByText("Erneut versuchen"));

    expect(await screen.findByText(EMPTY_SENT)).toBeTruthy();
  });
});
