import { Alert } from "react-native";
import type { AlertButton, AlertOptions } from "react-native";
import { confirmAction } from "../organisms/confirm-action";

type AlertArgs = Parameters<typeof Alert.alert>;

type AlertCall = {
  readonly title: AlertArgs[0];
  readonly message: AlertArgs[1];
  readonly buttons: AlertButton[];
  readonly options: AlertOptions | undefined;
};

function spyAlert(): AlertCall[] {
  const calls: AlertCall[] = [];
  jest.spyOn(Alert, "alert").mockImplementation((...args: AlertArgs) => {
    const [title, message, buttons, options] = args;
    calls.push({ title, message, buttons: buttons ?? [], options });
  });
  return calls;
}

const OPTIONS = {
  title: "Jonas blockieren?",
  message: "Ihr seht euch nicht mehr.",
  confirmLabel: "Blockieren",
  cancelLabel: "Abbrechen",
};

const buttonNamed = (call: AlertCall, text: string): AlertButton => {
  const button = call.buttons.find((candidate) => candidate.text === text);
  if (button === undefined) throw new Error(`No button "${text}".`);
  return button;
};

describe("confirmAction", () => {
  afterEach(() => jest.restoreAllMocks());

  it("AC-13 shows title, message, a cancel and a destructive confirm button", () => {
    const calls = spyAlert();

    void confirmAction({ ...OPTIONS, destructive: true });

    expect(calls[0].title).toBe(OPTIONS.title);
    expect(calls[0].message).toBe(OPTIONS.message);
    expect(calls[0].buttons.map((button) => [button.text, button.style])).toEqual([
      ["Abbrechen", "cancel"],
      ["Blockieren", "destructive"],
    ]);
  });

  it("AC-13 uses the default style when not destructive", () => {
    const calls = spyAlert();

    void confirmAction(OPTIONS);

    expect(buttonNamed(calls[0], "Blockieren").style).toBe("default");
  });

  it("AC-13 resolves true when the confirm button is pressed", async () => {
    const calls = spyAlert();
    const result = confirmAction(OPTIONS);

    buttonNamed(calls[0], "Blockieren").onPress?.();

    await expect(result).resolves.toBe(true);
  });

  it("AC-14 resolves false when the cancel button is pressed", async () => {
    const calls = spyAlert();
    const result = confirmAction(OPTIONS);

    buttonNamed(calls[0], "Abbrechen").onPress?.();

    await expect(result).resolves.toBe(false);
  });

  it("AC-14 resolves false on a dismissal outside the dialog or the Android back button", async () => {
    const calls = spyAlert();
    const result = confirmAction(OPTIONS);

    expect(calls[0].options?.cancelable).toBe(true);
    calls[0].options?.onDismiss?.();

    await expect(result).resolves.toBe(false);
    expect(calls).toHaveLength(1);
  });
});
