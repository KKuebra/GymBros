import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/shared/lib";
import {
  Button,
  CheckboxField,
  ChoiceGroup,
  ErrorView,
  FormError,
  Heading,
  Screen,
  StateView,
} from "@/shared/ui";
import type { Gym } from "../api/gym-membership.api";
import { useGymChoice } from "../hooks/useGymChoice";
import { useGyms } from "../hooks/useGyms";

type Mode = "onboarding" | "edit";

function toOption(gym: Gym) {
  return { value: gym.id, label: gym.name, description: gym.locationLabel };
}

type GymFieldsProps = {
  readonly gyms: readonly Gym[];
  readonly choice: ReturnType<typeof useGymChoice>;
  readonly onPicked: () => void;
};

function GymFields({ gyms, choice, onPicked }: GymFieldsProps) {
  const { t } = useTranslation();
  return (
    <>
      <CheckboxField
        label={t("gym.wellpass")}
        description={t("gym.wellpassHint")}
        checked={choice.hasWellpass}
        onChange={choice.setHasWellpass}
      />
      {!choice.hasWellpass && (
        <ChoiceGroup
          options={gyms.map(toOption)}
          selected={choice.gymId}
          onSelect={(id) => {
            choice.setGymId(id);
            onPicked();
          }}
        />
      )}
    </>
  );
}

function GymForm({
  gyms,
  mode,
}: {
  readonly gyms: readonly Gym[];
  readonly mode: Mode;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [missingGym, setMissingGym] = useState(false);
  const choice = useGymChoice(() =>
    mode === "edit" ? router.back() : router.replace("/"),
  );
  const { gymId, hasWellpass, save } = choice;

  const submit = () =>
    !hasWellpass && gymId === undefined ? setMissingGym(true) : save.mutate();
  const error = save.isError
    ? errorMessage(save.error, t)
    : missingGym
      ? t("gym.required")
      : undefined;

  return (
    <Screen>
      <Heading>{t(mode === "edit" ? "gym.editTitle" : "gym.title")}</Heading>
      <FormError message={error} />
      <GymFields
        gyms={gyms}
        choice={choice}
        onPicked={() => setMissingGym(false)}
      />
      <Button
        label={t(mode === "edit" ? "common.save" : "common.continue")}
        loading={save.isPending}
        onPress={submit}
      />
    </Screen>
  );
}

export function GymChoiceScreen({ mode }: { readonly mode: Mode }) {
  const { t } = useTranslation();
  const gyms = useGyms();
  if (gyms.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (gyms.isError)
    return <ErrorView error={gyms.error} onRetry={() => void gyms.refetch()} />;
  return <GymForm gyms={gyms.data.items} mode={mode} />;
}
