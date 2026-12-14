import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { CATEGORIES } from "@/shared/api";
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
import { CategoryLevelGroup } from "../components/CategoryLevelGroup";
import { useLevelForm } from "../hooks/useLevelForm";

type LevelFormScreenProps = { readonly mode: "onboarding" | "edit" };

export function LevelFormScreen({ mode }: LevelFormScreenProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const form = useLevelForm(() =>
    mode === "edit" ? router.back() : router.replace("/"),
  );
  const { stored, save } = form;

  if (stored.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (stored.isError)
    return (
      <ErrorView error={stored.error} onRetry={() => void stored.refetch()} />
    );

  const requiredText = form.showRequired ? t("levels.required") : undefined;
  return (
    <Screen>
      <Heading>{t("levels.title")}</Heading>
      <BodyText tone="secondary">{t("levels.intro")}</BodyText>
      <FormError
        message={save.isError ? errorMessage(save.error, t) : requiredText}
      />
      {CATEGORIES.map((category) => (
        <CategoryLevelGroup
          key={category}
          category={category}
          level={form.selection[category]}
          onChange={(level) => form.choose(category, level)}
        />
      ))}
      <Button
        label={t(mode === "edit" ? "common.save" : "common.continue")}
        loading={save.isPending}
        onPress={form.submit}
      />
    </Screen>
  );
}
