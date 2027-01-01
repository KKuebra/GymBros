import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ApiError } from "@/shared/api";
import { errorMessage } from "@/shared/lib";
import { Button, FormError, Heading, Screen } from "@/shared/ui";
import { SignUpFields } from "../components/SignUpFields";
import { useSignUpForm } from "../hooks/useSignUpForm";

export function SignUpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { values, setters, localError, mutation, submit } = useSignUpForm();
  // Field errors sit next to their field; everything else goes into the summary.
  const showSummary =
    mutation.error !== null &&
    !(mutation.error instanceof ApiError && mutation.error.fields.length > 0);

  return (
    <Screen>
      <Heading>{t("account.signUp.title")}</Heading>
      <FormError
        message={showSummary ? errorMessage(mutation.error, t) : undefined}
      />
      <SignUpFields
        values={values}
        setters={setters}
        localError={localError}
        serverError={mutation.error}
      />
      <Button
        label={t("account.signUp.submit")}
        loading={mutation.isPending}
        onPress={submit}
      />
      <Button
        label={t("account.signUp.toSignIn")}
        variant="text"
        onPress={() => router.replace("/sign-in")}
      />
    </Screen>
  );
}
