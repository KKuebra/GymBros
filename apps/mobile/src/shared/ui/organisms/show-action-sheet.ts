// Native action sheet (design decision: ActionSheetIOS on iOS, Alert elsewhere).
// Texts come from the caller; the sheet carries no text of its own.
import { ActionSheetIOS, Alert, Platform } from "react-native";
import type { AlertButton } from "react-native";

export type ActionSheetItem = {
  readonly label: string;
  readonly onPress: () => void;
  /** Shown in the destructive style (red on iOS); only the first one counts on iOS. */
  readonly destructive?: boolean;
};

export type ActionSheetOptions = {
  readonly title?: string;
  readonly items: readonly ActionSheetItem[];
  readonly cancelLabel: string;
};

export function showActionSheet(options: ActionSheetOptions): void {
  if (Platform.OS === "ios") showIosSheet(options);
  else showAlertSheet(options);
}

function showIosSheet({ title, items, cancelLabel }: ActionSheetOptions): void {
  const destructiveIndex = items.findIndex((item) => item.destructive === true);
  ActionSheetIOS.showActionSheetWithOptions(
    {
      title,
      options: [...items.map((item) => item.label), cancelLabel],
      cancelButtonIndex: items.length,
      destructiveButtonIndex: destructiveIndex === -1 ? undefined : destructiveIndex,
    },
    (index) => {
      // The cancel index is items.length, so it selects no item.
      if (index < items.length) items[index].onPress();
    },
  );
}

/** Android fallback: one Alert button per item plus a cancel button; outside tap cancels. */
function showAlertSheet({ title, items, cancelLabel }: ActionSheetOptions): void {
  const buttons: AlertButton[] = items.map((item) => ({
    text: item.label,
    onPress: item.onPress,
    style: item.destructive === true ? "destructive" : "default",
  }));
  buttons.push({ text: cancelLabel, style: "cancel" });
  Alert.alert(title ?? "", undefined, buttons, { cancelable: true });
}
