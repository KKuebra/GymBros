// Native confirmation dialog (design decision: Alert). Texts come from the caller.
import { Alert } from "react-native";

export type ConfirmActionOptions = {
  readonly title: string;
  /** Names the consequence ("Jonas sieht dich nicht mehr."). */
  readonly message?: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  /** Shows the confirm button in the destructive style. */
  readonly destructive?: boolean;
};

/**
 * Asks for confirmation. Resolves `true` only for the confirm button; cancel,
 * a tap outside and the Android back button resolve `false`.
 */
export function confirmAction({
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
}: ConfirmActionOptions): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: "cancel", onPress: () => resolve(false) },
        {
          text: confirmLabel,
          style: destructive ? "destructive" : "default",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
