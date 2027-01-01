import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import { StateView } from "./StateView";

type ErrorViewProps = {
  readonly error: unknown;
  readonly onRetry: () => void;
  /** Says what could not be loaded; replaces the text for the thrown error. */
  readonly message?: string;
};

/** Full-screen error state with a retry button; by default with the German text for the thrown error. */
export function ErrorView({ error, onRetry, message }: ErrorViewProps) {
  const { t } = useTranslation();
  return (
    <StateView
      kind="error"
      message={message ?? errorMessage(error, t)}
      retryLabel={t("common.retry")}
      onRetry={onRetry}
    />
  );
}
