import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useState } from "react";
import { resendCode, verifyEmail } from "../api/account.api";
import { useSession } from "./SessionProvider";

export function useVerifyForm(email: string) {
  const router = useRouter();
  const { startSession } = useSession();
  const [code, setCode] = useState("");

  const verify = useMutation({
    mutationFn: () => verifyEmail(email, code.trim()),
    onSuccess: async (tokens) => {
      await startSession(tokens);
      router.replace("/");
    },
  });
  const resend = useMutation({ mutationFn: () => resendCode(email) });

  return { code, setCode, verify, resend };
}
