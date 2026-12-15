import * as SecureStore from "expo-secure-store";

const STORAGE_KEY = "gymbro.swipeTutorialSeen";
const SEEN = "1";

/** Whether the first-time swipe explanation was already dismissed on this device. */
export async function hasSeenTutorial(): Promise<boolean> {
  return (await SecureStore.getItemAsync(STORAGE_KEY)) === SEEN;
}

export async function markTutorialSeen(): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEY, SEEN);
}
