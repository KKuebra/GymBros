import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { signUp } from "../api/account.api";
import { toIsoDate } from "../model/birth-date";
import type { SignUpLocalError } from "../model/sign-up-validation";
import { validateSignUp } from "../model/sign-up-validation";
import { CURRENT_TERMS_VERSION } from "../model/terms";

function useSignUpRequest(email: string, password: string) {
  const router = useRouter();
  return useMutation({
    mutationFn: (birthDate: Date) =>
      signUp({
        email: email.trim(),
        password,
        birthDate: toIsoDate(birthDate),
        acceptedTermsVersion: CURRENT_TERMS_VERSION,
      }),
    onSuccess: () =>
      router.push({ pathname: "/verify", params: { email: email.trim() } }),
  });
}

export function useSignUpForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");
  const [birthDate, setBirthDate] = useState<Date | undefined>();
  const [accepted, setAccepted] = useState(false);
  const [localError, setLocalError] = useState<SignUpLocalError | undefined>();

  const mutation = useSignUpRequest(email, password);

  const submit = () => {
    const problem = validateSignUp({
      password,
      passwordRepeat,
      birthDate,
      accepted,
    });
    setLocalError(problem);
    if (problem === undefined && birthDate !== undefined)
      mutation.mutate(birthDate);
  };

  return {
    values: { email, password, passwordRepeat, birthDate, accepted },
    setters: {
      setEmail,
      setPassword,
      setPasswordRepeat,
      setBirthDate,
      setAccepted,
    },
    localError,
    mutation,
    submit,
  };
}
