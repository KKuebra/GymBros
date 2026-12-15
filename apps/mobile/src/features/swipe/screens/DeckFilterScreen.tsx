import { useRouter } from "expo-router";
import { useState } from "react";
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
import type { DeckFilter } from "../api/deck-filter.api";
import { GoalFilterFields } from "../components/GoalFilterFields";
import { SportFilterFields } from "../components/SportFilterFields";
import { useDeckFilter, useSaveDeckFilter } from "../hooks/useDeckFilter";
import {
  filterFromForm,
  formFromFilter,
  isRangeValid,
  restrictsDeck,
} from "../model/filter-form";

function FilterEditor({ stored }: { readonly stored: DeckFilter | null }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [form, setForm] = useState(() => formFromFilter(stored));
  const { save, clear } = useSaveDeckFilter(() => router.back());
  const rangeValid = isRangeValid(form);
  const failure = save.error ?? clear.error;
  const error = rangeValid
    ? failure
      ? errorMessage(failure, t)
      : undefined
    : t("swipe.filter.rangeInvalid");
  return (
    <Screen>
      <Heading>{t("swipe.filter.title")}</Heading>
      <BodyText tone="secondary">{t("swipe.filter.intro")}</BodyText>
      <FormError message={error} />
      <SportFilterFields form={form} onChange={setForm} />
      <GoalFilterFields form={form} onChange={setForm} />
      <Button
        label={t("swipe.filter.apply")}
        loading={save.isPending}
        disabled={!rangeValid}
        onPress={() => save.mutate(filterFromForm(form))}
      />
      <Button
        label={t("swipe.filter.clear")}
        variant="secondary"
        loading={clear.isPending}
        disabled={stored === null && !restrictsDeck(form)}
        onPress={() => clear.mutate()}
      />
    </Screen>
  );
}

/** Loads the saved filter first so the form starts with it. */
export function DeckFilterScreen() {
  const { t } = useTranslation();
  const filter = useDeckFilter();
  if (filter.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (filter.isError)
    return (
      <ErrorView error={filter.error} onRetry={() => void filter.refetch()} />
    );
  return <FilterEditor stored={filter.data.filter} />;
}
