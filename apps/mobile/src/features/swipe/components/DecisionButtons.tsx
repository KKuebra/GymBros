import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { space } from "@/shared/theme";
import { Button } from "@/shared/ui";

type DecisionButtonsProps = {
  readonly name: string;
  readonly disabled: boolean;
  readonly onLike: () => void;
  readonly onSkip: () => void;
};

export function DecisionButtons({
  name,
  disabled,
  onLike,
  onSkip,
}: DecisionButtonsProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      <Button
        style={styles.button}
        label={t("swipe.skip", { name })}
        variant="secondary"
        disabled={disabled}
        onPress={onSkip}
      />
      <Button
        style={styles.button}
        label={t("swipe.like", { name })}
        disabled={disabled}
        onPress={onLike}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: space[3] },
  button: { flex: 1 },
});
