import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import {
  Button,
  FormError,
  Heading,
  Logo,
  Screen,
  TextField,
} from "@/shared/ui";
import { useSignInForm } from "../hooks/useSignInForm";

export function SignInScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { email, setEmail, password, setPassword, mutation } = useSignInForm();

  return (
    <Screen>
      <Logo />
      <Heading>{t("account.signIn.title")}</Heading>
      <FormError
        message={mutation.isError ? errorMessage(mutation.error, t) : undefined}
      />
      <TextField
        label={t("account.signIn.email")}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextField
        label={t("account.signIn.password")}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
      />
      <Button
        label={t("account.signIn.submit")}
        loading={mutation.isPending}
        disabled={email.trim() === "" || password === ""}
        onPress={() => mutation.mutate()}
      />
      <Button
        label={t("account.signIn.toSignUp")}
        variant="text"
        onPress={() => router.replace("/sign-up")}
      />
    </Screen>
  );
}
