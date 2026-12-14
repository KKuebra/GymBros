import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { signUp } from "../api/account.api";
import { toIsoBirthDate } from "../model/birth-date";
import { CURRENT_TERMS_VERSION } from "../model/terms";

export type SignUpLocalError = "birthDate" | "terms";

export function useSignUpForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [localError, setLocalError] = useState<SignUpLocalError | undefined>();

  const mutation = useMutation({
    mutationFn: (isoBirthDate: string) =>
      signUp({
        email: email.trim(),
        password,
        birthDate: isoBirthDate,
        acceptedTermsVersion: CURRENT_TERMS_VERSION,
      }),
    onSuccess: () =>
      router.push({ pathname: "/verify", params: { email: email.trim() } }),
  });

  const submit = () => {
    const iso = toIsoBirthDate(birthDate);
    if (iso === undefined) return setLocalError("birthDate");
    if (!accepted) return setLocalError("terms");
    setLocalError(undefined);
    mutation.mutate(iso);
  };

  return {
    values: { email, password, birthDate, accepted },
    setters: { setEmail, setPassword, setBirthDate, setAccepted },
    localError,
    mutation,
    submit,
  };
}
