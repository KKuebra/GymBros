import { useTranslation } from "react-i18next";
import { fieldErrorMessage } from "@/shared/lib";
import { BodyText, CheckboxField, TextField } from "@/shared/ui";
import type { SignUpLocalError } from "../hooks/useSignUpForm";

type SignUpFieldsProps = {
  readonly values: {
    readonly email: string;
    readonly password: string;
    readonly birthDate: string;
    readonly accepted: boolean;
  };
  readonly setters: {
    readonly setEmail: (value: string) => void;
    readonly setPassword: (value: string) => void;
    readonly setBirthDate: (value: string) => void;
    readonly setAccepted: (value: boolean) => void;
  };
  readonly localError: SignUpLocalError | undefined;
  readonly serverError: unknown;
};

type Setters = SignUpFieldsProps["setters"];

function CredentialFields({
  values,
  setters,
  serverError,
}: Pick<SignUpFieldsProps, "values" | "serverError"> & {
  readonly setters: Setters;
}) {
  const { t } = useTranslation();
  return (
    <>
      <TextField
        label={t("account.signUp.email")}
        value={values.email}
        onChangeText={setters.setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={fieldErrorMessage(serverError, "email", t)}
      />
      <TextField
        label={t("account.signUp.password")}
        hint={t("account.signUp.passwordHint")}
        value={values.password}
        onChangeText={setters.setPassword}
        secureTextEntry
        autoComplete="new-password"
        error={fieldErrorMessage(serverError, "password", t)}
      />
    </>
  );
}

export function SignUpFields(props: SignUpFieldsProps) {
  const { t } = useTranslation();
  const { values, setters, localError, serverError } = props;
  const birthError =
    localError === "birthDate"
      ? t("account.signUp.birthDateInvalid")
      : fieldErrorMessage(serverError, "birthDate", t);

  return (
    <>
      <CredentialFields
        values={values}
        setters={setters}
        serverError={serverError}
      />
      <TextField
        label={t("account.signUp.birthDate")}
        hint={t("account.signUp.birthDateHint")}
        value={values.birthDate}
        onChangeText={setters.setBirthDate}
        keyboardType="numbers-and-punctuation"
        error={birthError}
      />
      <CheckboxField
        label={t("account.signUp.terms")}
        checked={values.accepted}
        onChange={setters.setAccepted}
      />
      {localError === "terms" && (
        <BodyText tone="error">{t("account.signUp.termsRequired")}</BodyText>
      )}
    </>
  );
}
