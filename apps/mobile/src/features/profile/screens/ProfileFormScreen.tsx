import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { errorMessage, fieldErrorMessage } from "@/shared/lib";
import {
  Button,
  ErrorView,
  FormError,
  Heading,
  Screen,
  StateView,
  TextField,
} from "@/shared/ui";
import type { Profile } from "../api/profile.api";
import { PhotoPicker } from "../components/PhotoPicker";
import { ProfileTextFields } from "../components/ProfileTextFields";
import { useProfile } from "../hooks/useProfile";
import { useProfileForm } from "../hooks/useProfileForm";

type Mode = "onboarding" | "edit";

type ProfileFieldsProps = {
  readonly form: ReturnType<typeof useProfileForm>;
  readonly existing: Profile | null;
  readonly nameError: string | undefined;
  readonly strengthError: string | undefined;
  readonly seekingError: string | undefined;
};

function ProfileFields({
  form,
  existing,
  nameError,
  strengthError,
  seekingError,
}: ProfileFieldsProps) {
  const { t } = useTranslation();
  const { picker } = form;
  return (
    <>
      <PhotoPicker
        photo={picker.photo}
        stored={existing?.photo ?? null}
        name={form.displayName}
        denied={picker.denied}
        failed={picker.failed}
        onPick={() => void picker.pick()}
      />
      <TextField
        label={t("profile.displayName")}
        hint={t("profile.displayNameHint")}
        value={form.displayName}
        onChangeText={form.setDisplayName}
        maxLength={30}
        error={nameError}
      />
      <ProfileTextFields
        draft={form.details}
        onChange={form.setDetails}
        strengthError={strengthError}
        seekingError={seekingError}
      />
    </>
  );
}

const FIELDS = ["displayName", "strengthText", "seekingText", "photo"] as const;

/** Field-level texts of the save error; anything not tied to a field goes to `otherError`. */
function useSaveErrors(error: unknown) {
  const { t } = useTranslation();
  const [nameError, strengthError, seekingError, photoError] = FIELDS.map(
    (field) => fieldErrorMessage(error, field, t),
  );
  const hasFieldError = [nameError, strengthError, seekingError].some(Boolean);
  const otherError =
    error !== null && error !== undefined && !hasFieldError
      ? errorMessage(error, t)
      : undefined;
  return { nameError, strengthError, seekingError, photoError, otherError };
}

function ProfileForm({
  mode,
  existing,
}: {
  readonly mode: Mode;
  readonly existing: Profile | null;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const form = useProfileForm(existing, () =>
    mode === "edit" ? router.back() : router.replace("/onboarding/goals"),
  );
  const { save } = form;
  const { nameError, strengthError, seekingError, photoError, otherError } =
    useSaveErrors(save.error);

  return (
    <Screen>
      <Heading>
        {t(mode === "edit" ? "profile.editTitle" : "profile.setupTitle")}
      </Heading>
      <FormError message={photoError ?? otherError} />
      <ProfileFields
        form={form}
        existing={existing}
        nameError={nameError}
        strengthError={strengthError}
        seekingError={seekingError}
      />
      <Button
        label={t("common.save")}
        loading={save.isPending}
        disabled={form.displayName.trim() === ""}
        onPress={() => save.mutate()}
      />
    </Screen>
  );
}

/** Loads the stored profile first so the edit form starts with the current name. */
export function ProfileFormScreen({ mode }: { readonly mode: Mode }) {
  const { t } = useTranslation();
  const profile = useProfile();
  if (profile.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (profile.isError)
    return (
      <ErrorView error={profile.error} onRetry={() => void profile.refetch()} />
    );
  return <ProfileForm mode={mode} existing={profile.data.profile} />;
}
