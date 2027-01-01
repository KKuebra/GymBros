// Ionicons stand-in for component tests: the real icon set may render an empty
// Text while its font is not loaded, which hides the icon name. This one renders
// a Text with testID `icon-<name>` and the icon colour, so tests can assert both.
// Usage: jest.mock("@expo/vector-icons", () => ({ Ionicons:
//   jest.requireActual<MockIoniconsModule>("@test/ionicons-mock").MockIonicons }));
import { createElement } from "react";
import { Text } from "react-native";

type MockIconProps = { readonly name: string; readonly color?: string };

export type MockIoniconsModule = { readonly MockIonicons: unknown };

export function MockIonicons({ name, color }: MockIconProps) {
  return createElement(Text, { testID: `icon-${name}`, style: { color } });
}
