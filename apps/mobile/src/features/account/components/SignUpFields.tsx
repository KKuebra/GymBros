import { useTranslation } from "react-i18next";
import { fieldErrorMessage } from "@/shared/lib";
import { BodyText, CheckboxField, TextField } from "@/shared/ui";
import type { SignUpLocalError } from "../model/sign-up-validation";
import { BirthDateField } from "./BirthDateField";

type SignUpFieldsProps = {
  readonly values: {
    readonly email: string;
    readonly password: string;
    readonly passwordRepeat: string;
    readonly birthDate: Date | undefined;
    readonly accepted: boolean;
  };
  readonly setters: {
    readonly setEmail: (value: string) => void;
    readonly setPassword: (value: string) => void;
    readonly setPasswordRepeat: (value: string) => void;
    readonly setBirthDate: (value: Date) => void;
    readonly setAccepted: (value: boolean) => void;
  };
  readonly localError: SignUpLocalError | undefined;
  readonly serverError: unknown;
};

type Setters = SignUpFieldsProps["setters"];

function PasswordFields({
  values,
  setters,
  localError,
  serverError,
}: Pick<SignUpFieldsProps, "values" | "localError" | "serverError"> & {
  readonly setters: Setters;
}) {
  const { t } = useTranslation();
  return (
    <>
      <TextField
        label={t("account.signUp.password")}
        hint={t("account.signUp.passwordHint")}
        value={values.password}
        onChangeText={setters.setPassword}
        secureTextEntry
        autoComplete="new-password"
        error={fieldErrorMessage(serverError, "password", t)}
      />
      <TextField
        label={t("account.signUp.passwordRepeat")}
        value={values.passwordRepeat}
        onChangeText={setters.setPasswordRepeat}
        secureTextEntry
        autoComplete="new-password"
        error={
          localError === "passwordMismatch"
            ? t("account.signUp.passwordMismatch")
            : undefined
        }
      />
    </>
  );
}

function CredentialFields({
  values,
  setters,
  localError,
  serverError,
}: Pick<SignUpFieldsProps, "values" | "localError" | "serverError"> & {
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
      <PasswordFields
        values={values}
        setters={setters}
        localError={localError}
        serverError={serverError}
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
        localError={localError}
        serverError={serverError}
      />
      <BirthDateField
        value={values.birthDate}
        onChange={setters.setBirthDate}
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
