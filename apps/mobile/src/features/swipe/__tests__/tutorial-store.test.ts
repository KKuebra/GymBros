import * as SecureStore from "expo-secure-store";
import { hasSeenTutorial, markTutorialSeen } from "../model/tutorial-store";

jest.mock("expo-secure-store", () => {
  const values = new Map<string, string>();
  return {
    getItemAsync: jest.fn((key: string) =>
      Promise.resolve(values.get(key) ?? null),
    ),
    setItemAsync: jest.fn((key: string, value: string) => {
      values.set(key, value);
      return Promise.resolve();
    }),
  };
});

describe("swipe tutorial store", () => {
  it("has not seen the tutorial on a fresh device", async () => {
    expect(await hasSeenTutorial()).toBe(false);
  });

  it("remembers a dismissed tutorial in the secure store", async () => {
    await markTutorialSeen();

    expect(await hasSeenTutorial()).toBe(true);
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(1);
  });
});
