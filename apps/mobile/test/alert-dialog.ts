// Native `Alert` dialogs in screen tests: records them and presses their buttons.
// Restore the spy after each test with `jest.restoreAllMocks()`.
import { act } from "@testing-library/react-native";
import { Alert } from "react-native";
import type { AlertButton } from "react-native";

type AlertArgs = Parameters<typeof Alert.alert>;

export type Dialog = {
  readonly title: AlertArgs[0];
  readonly message: AlertArgs[1];
  readonly buttons: AlertButton[];
};

/** Every dialog opened from now on, oldest first. */
export function recordDialogs(): Dialog[] {
  const dialogs: Dialog[] = [];
  jest.spyOn(Alert, "alert").mockImplementation((...args: AlertArgs) => {
    const [title, message, buttons] = args;
    dialogs.push({ title, message, buttons: buttons ?? [] });
  });
  return dialogs;
}

export async function pressDialogButton(
  dialog: Dialog,
  label: string,
): Promise<void> {
  const button = dialog.buttons.find(({ text }) => text === label);
  if (button === undefined) throw new Error(`No dialog button "${label}".`);
  await act(() => {
    button.onPress?.();
    return Promise.resolve();
  });
}
