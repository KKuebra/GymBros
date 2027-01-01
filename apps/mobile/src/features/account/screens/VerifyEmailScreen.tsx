import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import {
  BodyText,
  Button,
  FormError,
  Heading,
  Screen,
  TextField,
} from "@/shared/ui";
import { useVerifyForm } from "../hooks/useVerifyForm";

export function VerifyEmailScreen() {
  const { t } = useTranslation();
  const { email = "" } = useLocalSearchParams<{ email?: string }>();
  const { code, setCode, verify, resend } = useVerifyForm(email);

  return (
    <Screen>
      <Heading>{t("account.verify.title")}</Heading>
      <BodyText tone="secondary">{t("account.verify.intro")}</BodyText>
      <FormError
        message={verify.isError ? errorMessage(verify.error, t) : undefined}
      />
      <TextField
        label={t("account.verify.code")}
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        maxLength={6}
        textContentType="oneTimeCode"
      />
      <Button
        label={t("account.verify.submit")}
        loading={verify.isPending}
        disabled={code.trim().length !== 6}
        onPress={() => verify.mutate()}
      />
      <Button
        label={t("account.verify.resend")}
        variant="secondary"
        loading={resend.isPending}
        onPress={() => resend.mutate()}
      />
      {resend.isSuccess && (
        <BodyText tone="success">{t("account.verify.resent")}</BodyText>
      )}
      {resend.isError && (
        <BodyText tone="error">{errorMessage(resend.error, t)}</BodyText>
      )}
    </Screen>
  );
}
