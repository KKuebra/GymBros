import { ActivityIndicator, StyleSheet, View } from "react-native";
import { color, space } from "@/shared/theme";
import { BodyText } from "../atoms/BodyText";
import { Button } from "../atoms/Button";

type StateViewProps =
  | { readonly kind: "loading"; readonly message?: string }
  | {
      readonly kind: "error";
      readonly message: string;
      readonly retryLabel: string;
      readonly onRetry: () => void;
    }
  | {
      readonly kind: "empty";
      readonly message: string;
      readonly actionLabel?: string;
      readonly onAction?: () => void;
    };

/** Loading, error with retry, and empty state with at most one action. */
export function StateView(props: StateViewProps) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      {props.kind === "loading" && (
        <ActivityIndicator color={color.accent.default} size="large" />
      )}
      {props.message !== undefined && (
        <BodyText tone="secondary">{props.message}</BodyText>
      )}
      {props.kind === "error" && (
        <Button
          label={props.retryLabel}
          variant="secondary"
          onPress={props.onRetry}
        />
      )}
      {props.kind === "empty" &&
        props.actionLabel !== undefined &&
        props.onAction !== undefined && (
          <Button label={props.actionLabel} onPress={props.onAction} />
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space[4],
    padding: space[5],
  },
});
