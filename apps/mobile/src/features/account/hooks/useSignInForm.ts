import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { signIn } from "../api/account.api";
import { useSession } from "./SessionProvider";

export function useSignInForm() {
  const router = useRouter();
  const { startSession } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const mutation = useMutation({
    mutationFn: () => signIn(email.trim(), password),
    onSuccess: async (tokens) => {
      await startSession(tokens);
      router.replace("/");
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "EMAIL_NOT_VERIFIED") {
        router.push({ pathname: "/verify", params: { email: email.trim() } });
      }
    },
  });

  return { email, setEmail, password, setPassword, mutation };
}
