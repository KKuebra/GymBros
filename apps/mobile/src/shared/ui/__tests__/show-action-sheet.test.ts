import { ActionSheetIOS, Alert, Platform } from "react-native";
import type { ActionSheetIOSOptions, AlertButton } from "react-native";
import { showActionSheet } from "../organisms/show-action-sheet";

type SheetCallback = (index: number) => void;

/** Runs every test of the block with the given Platform.OS and restores mocks after. */
function withPlatform(os: "ios" | "android") {
  let replaced: { restore: () => void } | undefined;
  beforeEach(() => {
    replaced = jest.replaceProperty(Platform, "OS", os);
  });
  afterEach(() => {
    replaced?.restore();
    jest.restoreAllMocks();
  });
}

function makeItems() {
  return [
    { label: "Melden", onPress: jest.fn() },
    { label: "Blockieren", onPress: jest.fn(), destructive: true },
    { label: "Match beenden", onPress: jest.fn(), destructive: true },
  ];
}

function spyIosSheet() {
  const calls: { options: ActionSheetIOSOptions; select: SheetCallback }[] = [];
  jest
    .spyOn(ActionSheetIOS, "showActionSheetWithOptions")
    .mockImplementation(
      (options: ActionSheetIOSOptions, select: SheetCallback) => {
        calls.push({ options, select });
      },
    );
  return calls;
}

function spyAlert() {
  return jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
}

function alertButtons(spy: ReturnType<typeof spyAlert>): AlertButton[] {
  return spy.mock.calls[0]?.[2] ?? [];
}

describe("showActionSheet on iOS", () => {
  withPlatform("ios");

  it("AC-10 passes labels, cancel last, cancel index, first destructive index and title", () => {
    const calls = spyIosSheet();

    showActionSheet({ title: "Jonas", items: makeItems(), cancelLabel: "Abbrechen" });

    expect(calls).toHaveLength(1);
    expect(calls[0].options).toEqual({
      title: "Jonas",
      options: ["Melden", "Blockieren", "Match beenden", "Abbrechen"],
      cancelButtonIndex: 3,
      destructiveButtonIndex: 1,
    });
  });

  it("AC-11 calls exactly the onPress of the selected item", () => {
    const calls = spyIosSheet();
    const items = makeItems();
    showActionSheet({ items, cancelLabel: "Abbrechen" });

    calls[0].select(2);

    expect(items[2].onPress).toHaveBeenCalledTimes(1);
    expect(items[0].onPress).not.toHaveBeenCalled();
    expect(items[1].onPress).not.toHaveBeenCalled();
  });

  it("AC-11 calls no onPress when the user cancels", () => {
    const calls = spyIosSheet();
    const items = makeItems();
    showActionSheet({ items, cancelLabel: "Abbrechen" });

    calls[0].select(3);

    items.forEach((item) => expect(item.onPress).not.toHaveBeenCalled());
  });

  it("AC-10 sets no destructive index when no item is destructive", () => {
    const calls = spyIosSheet();

    showActionSheet({
      items: [{ label: "Melden", onPress: jest.fn() }],
      cancelLabel: "Abbrechen",
    });

    expect(calls[0].options.destructiveButtonIndex).toBeUndefined();
  });

  it("offers only cancel for empty items", () => {
    const calls = spyIosSheet();

    expect(() => showActionSheet({ items: [], cancelLabel: "Abbrechen" })).not.toThrow();
    expect(calls[0].options.options).toEqual(["Abbrechen"]);
    expect(calls[0].options.cancelButtonIndex).toBe(0);
    expect(() => calls[0].select(0)).not.toThrow();
  });
});

describe("showActionSheet on Android", () => {
  withPlatform("android");

  it("AC-12 shows an Alert with the title, one button per item and a cancel button", () => {
    const alert = spyAlert();
    const sheet = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions");

    expect(() =>
      showActionSheet({ title: "Jonas", items: makeItems(), cancelLabel: "Abbrechen" }),
    ).not.toThrow();

    expect(sheet).not.toHaveBeenCalled();
    expect(alert.mock.calls[0]?.[0]).toBe("Jonas");
    expect(alertButtons(alert).map((button) => [button.text, button.style])).toEqual([
      ["Melden", "default"],
      ["Blockieren", "destructive"],
      ["Match beenden", "destructive"],
      ["Abbrechen", "cancel"],
    ]);
  });

  it("AC-12 selecting a button calls exactly that item; cancel calls nothing", () => {
    const alert = spyAlert();
    const items = makeItems();
    showActionSheet({ items, cancelLabel: "Abbrechen" });
    const buttons = alertButtons(alert);

    buttons[1].onPress?.();
    buttons[3].onPress?.();

    expect(items[1].onPress).toHaveBeenCalledTimes(1);
    expect(items[0].onPress).not.toHaveBeenCalled();
    expect(items[2].onPress).not.toHaveBeenCalled();
  });

  it("AC-12 offers only cancel for empty items", () => {
    const alert = spyAlert();

    showActionSheet({ items: [], cancelLabel: "Abbrechen" });

    expect(alertButtons(alert).map((button) => button.text)).toEqual(["Abbrechen"]);
  });
});
