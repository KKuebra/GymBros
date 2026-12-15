export type SignUpLocalError = "passwordMismatch" | "birthDate" | "terms";

type SignUpInput = {
  readonly password: string;
  readonly passwordRepeat: string;
  readonly birthDate: Date | undefined;
  readonly accepted: boolean;
};

/** The first problem the app can find itself; the server validates the rest. */
export function validateSignUp(
  input: SignUpInput,
): SignUpLocalError | undefined {
  if (input.password !== input.passwordRepeat) return "passwordMismatch";
  if (input.birthDate === undefined) return "birthDate";
  if (!input.accepted) return "terms";
  return undefined;
}
