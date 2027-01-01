import { StyleSheet, Text } from "react-native";
import { color, fontSize } from "@/shared/theme";

type BodyTextProps = {
  readonly children: string;
  readonly tone?: "primary" | "secondary" | "error" | "success";
};

const TONE_COLOR = {
  primary: color.text.primary,
  secondary: color.text.secondary,
  error: color.status.error,
  success: color.status.success,
} as const;

export function BodyText({ children, tone = "primary" }: BodyTextProps) {
  return (
    <Text style={[styles.text, { color: TONE_COLOR[tone] }]}>{children}</Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSize.body, lineHeight: fontSize.body * 1.5 },
});
