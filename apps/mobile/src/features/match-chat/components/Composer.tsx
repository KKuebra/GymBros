import { useTranslation } from "react-i18next";
import { StyleSheet, TextInput, View } from "react-native";
import { color, fontSize, radius, size, space } from "@/shared/theme";
import { BodyText, Button } from "@/shared/ui";
import { MAX_MESSAGE_LENGTH } from "../model/messages";

type ComposerProps = {
  readonly draft: string;
  readonly onChange: (text: string) => void;
  readonly onSend: () => void;
  readonly canSend: boolean;
  readonly sending: boolean;
  readonly error: string | undefined;
};

export function Composer({
  draft,
  onChange,
  onSend,
  canSend,
  sending,
  error,
}: ComposerProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.box}>
      {error !== undefined && <BodyText tone="error">{error}</BodyText>}
      {draft.length > MAX_MESSAGE_LENGTH && (
        <BodyText tone="error">
          {t("match.chat.counter", { count: draft.length })}
        </BodyText>
      )}
      <TextInput
        accessibilityLabel={t("match.chat.placeholder")}
        placeholder={t("match.chat.placeholder")}
        placeholderTextColor={color.text.secondary}
        value={draft}
        onChangeText={onChange}
        multiline
        style={styles.input}
      />
      <Button
        label={t("match.chat.send")}
        loading={sending}
        disabled={!canSend}
        onPress={onSend}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: space[2],
    padding: space[3],
    borderTopWidth: 1,
    borderTopColor: color.border.decorative,
  },
  input: {
    minHeight: size.touch.min,
    maxHeight: 120,
    paddingHorizontal: space[3],
    borderRadius: radius.s,
    borderWidth: 1,
    borderColor: color.border.control,
    backgroundColor: color.surface.default,
    color: color.text.primary,
    fontSize: fontSize.body,
  },
});
