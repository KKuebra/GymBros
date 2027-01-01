// GB-042: edge cases of the "Anfragen" screen.
import { act, fireEvent, screen } from "@testing-library/react-native";
import "@/shared/i18n";
import { pressDialogButton, recordDialogs } from "@test/alert-dialog";
import { answerApi } from "@test/api-answers";
import type { MockIoniconsModule } from "@test/ionicons-mock";
import { renderWithProviders, settleQueries } from "@test/render-with-providers";
import { LikesScreen } from "../screens/LikesScreen";

const mockApiRequest = jest.fn();

jest.mock("@/shared/api", () => ({
  ...jest.requireActual<object>("@/shared/api"),
  apiRequest: (...args: unknown[]) => mockApiRequest(...args) as unknown,
}));
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
}));
jest.mock("@expo/vector-icons", () => ({
  Ionicons:
    jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons,
}));

const person = (displayName: string) => ({
  userId: "j",
  displayName,
  gymName: "Wellpass",
  photo: null,
  ratings: [],
  goals: [],
  strengthText: null,
  seekingFocus: [],
  seekingText: null,
  likedAt: "2026-12-15T10:00:00.000Z",
});

const RECEIVED = "GET /me/likes-received";
const SENT = "GET /me/likes";
const NOTHING = { [RECEIVED]: { items: [] }, [SENT]: { items: [] } };

const answerWith = (answers: Record<string, unknown>) =>
  mockApiRequest.mockImplementation(answerApi({ ...NOTHING, ...answers }));

const openWithdrawDialog = async () => {
  await renderWithProviders(<LikesScreen />);
  await fireEvent.press(screen.getByText("Gesendet"));
  await fireEvent.press(await screen.findByText("Anfrage zurückziehen"));
};

describe("LikesScreen edge cases", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("AC-14 AC-15 ends an accepted request after confirming", async () => {
    const dialogs = recordDialogs();
    answerWith({
      [SENT]: { items: [{ ...person("Jonas"), matched: true, matchId: "m1" }] },
    });
    await openWithdrawDialog();
    expect(dialogs[0].title).toBe("Anfrage zurückziehen?");
    expect(dialogs[0].buttons.map(({ text }) => text)).toEqual([
      "Abbrechen",
      "Zurückziehen",
    ]);

    answerWith({ "DELETE /me/likes/j": undefined });
    await pressDialogButton(dialogs[0], "Zurückziehen");

    expect(await screen.findByText("Anfrage zurückgezogen.")).toBeTruthy();
    expect(mockApiRequest).toHaveBeenCalledWith("/me/likes/j", {
      method: "DELETE",
    });
  });

  it("renders a long name with braces literally in the dialog", async () => {
    const name = "{{count}} {Maximiliane-Friederike} $t(common.appName)";
    const dialogs = recordDialogs();
    answerWith({
      [SENT]: { items: [{ ...person(name), matched: false, matchId: null }] },
    });

    await openWithdrawDialog();

    expect(dialogs[0].message).toBe(
      `${name} kann danach wieder in deinem Swipe-Stapel auftauchen.`,
    );
  });

  it("AC-11 sends one request for a double tap on Zusagen", async () => {
    answerWith({ [RECEIVED]: { items: [person("Jonas")] } });
    await renderWithProviders(<LikesScreen />);
    const accept = await screen.findByText("Zusagen");
    mockApiRequest.mockImplementation(() => new Promise(() => undefined));

    await fireEvent.press(accept);
    // React Query reports "pending" to the buttons in the next timer tick.
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
    await fireEvent.press(screen.getByText("Zusagen"));

    expect(
      mockApiRequest.mock.calls.filter(([path]) => path === "/swipes"),
    ).toHaveLength(1);
  });

  it("AC-11 shows no sent toast when accepting leads to no match", async () => {
    answerWith({ [RECEIVED]: { items: [person("Jonas")] } });
    const queryClient = await renderWithProviders(<LikesScreen />);
    const accept = await screen.findByText("Zusagen");
    answerWith({ "POST /swipes": { decision: "like", match: null } });

    await fireEvent.press(accept);

    expect(
      await screen.findByText("Gerade wartet keine Anfrage auf dich."),
    ).toBeTruthy();
    await settleQueries(queryClient);
    expect(screen.queryByText(/geschickt/)).toBeNull();
  });
});
