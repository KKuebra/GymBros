import { StyleSheet, Text } from "react-native";
import { color, fontSize, radius, space } from "@/shared/theme";

type FormErrorProps = { readonly message: string | undefined };

/** Error summary at the top of a form; renders nothing without a message. */
export function FormError({ message }: FormErrorProps) {
  if (message === undefined) return null;
  return (
    <Text accessibilityRole="alert" style={styles.box}>
      {`Fehler: ${message}`}
    </Text>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: space[3],
    borderRadius: radius.s,
    borderWidth: 2,
    borderColor: color.status.error,
    color: color.status.error,
    fontSize: fontSize.body,
  },
});
