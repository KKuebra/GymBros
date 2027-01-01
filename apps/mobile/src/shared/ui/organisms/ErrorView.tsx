import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import { StateView } from "./StateView";

type ErrorViewProps = { readonly error: unknown; readonly onRetry: () => void };

/** Full-screen error state with German text for the thrown error and a retry button. */
export function ErrorView({ error, onRetry }: ErrorViewProps) {
  const { t } = useTranslation();
  return (
    <StateView
      kind="error"
      message={errorMessage(error, t)}
      retryLabel={t("common.retry")}
      onRetry={onRetry}
    />
  );
}
