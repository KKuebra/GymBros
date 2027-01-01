export type DeleteUserMode = "dry-run" | "confirm";

export type DeleteUserArgs =
  | {
      readonly kind: "run";
      readonly email: string;
      readonly mode: DeleteUserMode;
    }
  | { readonly kind: "usage-error"; readonly message: string };

const USAGE =
  "Usage: npm run ops:delete-user -w @gymbro/api -- <email> (--dry-run | --confirm)";

/** Parses `<email> --dry-run|--confirm`; exactly one flag is required. */
export function parseDeleteUserArgs(argv: readonly string[]): DeleteUserArgs {
  const flags = argv.filter((argument) => argument.startsWith("--"));
  const positional = argv.filter((argument) => !argument.startsWith("--"));
  const dryRun = flags.includes("--dry-run");
  const confirm = flags.includes("--confirm");
  const unknown = flags.filter(
    (flag) => flag !== "--dry-run" && flag !== "--confirm",
  );

  if (unknown.length > 0 || positional.length !== 1 || dryRun === confirm) {
    return { kind: "usage-error", message: USAGE };
  }
  const email = (positional[0] ?? "").trim().toLowerCase();
  return { kind: "run", email, mode: confirm ? "confirm" : "dry-run" };
}
