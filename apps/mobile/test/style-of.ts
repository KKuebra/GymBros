// Flattened style of a rendered host element, for component tests that check
// layout or token values (e.g. touch target size, colour token).
import { StyleSheet } from "react-native";
import type { StyleProp, TextStyle, ViewStyle } from "react-native";

type WithStyle = { readonly props: { readonly style?: unknown } };
type AnyStyle = ViewStyle & TextStyle;

export function styleOf(element: WithStyle): AnyStyle {
  return StyleSheet.flatten(element.props.style as StyleProp<AnyStyle>) ?? {};
}
