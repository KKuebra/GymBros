import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { errorMessage } from "@/shared/lib";
import { color, radius, space } from "@/shared/theme";
import {
  BodyText,
  Button,
  ErrorView,
  FormError,
  Heading,
  RoundButton,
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

function SheetHead() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={styles.head}>
      <Heading>{t("swipe.filter.title")}</Heading>
      <RoundButton
        icon="close"
        label={t("swipe.filter.close")}
        variant="onPhotoDark"
        size="s"
        onPress={() => router.back()}
      />
    </View>
  );
}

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
      <SheetHead />
      <BodyText tone="secondary">{t("swipe.filter.intro")}</BodyText>
      <FormError message={error} />
      <SportFilterFields form={form} onChange={setForm} />
      <GoalFilterFields form={form} onChange={setForm} />
      <View style={styles.foot}>
        <Button
          label={t("swipe.filter.clear")}
          variant="text"
          loading={clear.isPending}
          disabled={stored === null && !restrictsDeck(form)}
          onPress={() => clear.mutate()}
        />
        <Button
          label={t("swipe.filter.apply")}
          loading={save.isPending}
          disabled={!rangeValid}
          onPress={() => save.mutate(filterFromForm(form))}
          style={styles.apply}
        />
      </View>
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

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    paddingTop: space[3],
    borderTopWidth: 1,
    borderTopColor: color.border.decorative,
  },
  apply: { flex: 1, borderRadius: radius.pill },
});
