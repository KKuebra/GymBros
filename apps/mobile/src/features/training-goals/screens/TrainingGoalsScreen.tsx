import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import {
  BodyText,
  Button,
  ErrorView,
  FormError,
  Heading,
  Screen,
  StateView,
} from "@/shared/ui";
import { GoalPicker } from "../components/GoalPicker";
import { useTrainingGoalsForm } from "../hooks/useTrainingGoals";

type TrainingGoalsScreenProps = { readonly mode: "onboarding" | "edit" };

/** Onboarding: optional step after the profile. Edit: change the goals later. */
export function TrainingGoalsScreen({ mode }: TrainingGoalsScreenProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const done = () => (mode === "edit" ? router.back() : router.replace("/"));
  const form = useTrainingGoalsForm(done);
  const { stored, save } = form;

  if (stored.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (stored.isError)
    return (
      <ErrorView error={stored.error} onRetry={() => void stored.refetch()} />
    );
  return (
    <Screen>
      <Heading>{t("goals.title")}</Heading>
      <BodyText tone="secondary">{t("goals.intro")}</BodyText>
      <FormError
        message={save.isError ? errorMessage(save.error, t) : undefined}
      />
      <GoalPicker selected={form.selected} onToggle={form.toggle} />
      <Button
        label={t("common.save")}
        loading={save.isPending}
        onPress={() => save.mutate()}
      />
      {mode === "onboarding" && (
        <Button label={t("goals.skip")} variant="text" onPress={done} />
      )}
    </Screen>
  );
}
