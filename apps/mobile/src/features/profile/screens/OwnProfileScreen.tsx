import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useSession } from "@/features/account";
import { useMembership } from "@/features/gym-membership";
import { LevelSummary, useAssessments } from "@/features/level-form";
import { GoalSummary, useTrainingGoals } from "@/features/training-goals";
import { space } from "@/shared/theme";
import {
  BodyText,
  Button,
  ErrorView,
  Heading,
  Screen,
  StateView,
} from "@/shared/ui";
import { ProfilePhoto } from "../components/ProfilePhoto";
import { ProfileTexts } from "../components/ProfileTexts";
import type { Profile } from "../api/profile.api";
import { useProfile } from "../hooks/useProfile";

const PHOTO_SIZE = 120;

function GymAndLevels() {
  const { t } = useTranslation();
  const membership = useMembership().data?.membership;
  const assessments = useAssessments().data?.assessments ?? [];
  const goals = useTrainingGoals().data?.goals ?? [];
  return (
    <>
      {membership?.hasWellpass === true && (
        <BodyText>{t("profile.wellpassOn")}</BodyText>
      )}
      {membership?.gym != null && (
        <BodyText>{t("profile.gym", { name: membership.gym.name })}</BodyText>
      )}
      <Heading level={2}>{t("profile.levels")}</Heading>
      <LevelSummary ratings={assessments} />
      <Heading level={2}>{t("profile.goals")}</Heading>
      <GoalSummary goals={goals} />
    </>
  );
}

function EditActions() {
  const { t } = useTranslation();
  const router = useRouter();
  const { endSession } = useSession();
  return (
    <>
      <Button
        label={t("community.own.open")}
        variant="secondary"
        onPress={() => router.push("/own-posts")}
      />
      <Button
        label={t("profile.editName")}
        variant="secondary"
        onPress={() => router.push("/edit/profile")}
      />
      <Button
        label={t("profile.editGym")}
        variant="secondary"
        onPress={() => router.push("/edit/gym")}
      />
      <Button
        label={t("profile.editLevels")}
        variant="secondary"
        onPress={() => router.push("/edit/levels")}
      />
      <Button
        label={t("profile.editGoals")}
        variant="secondary"
        onPress={() => router.push("/edit/goals")}
      />
      <Button
        label={t("account.signOut")}
        variant="text"
        onPress={() => void endSession()}
      />
    </>
  );
}

function Header({ profile }: { readonly profile: Profile | null }) {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <ProfilePhoto
        name={profile?.displayName ?? ""}
        photo={profile?.photo ?? null}
        size={PHOTO_SIZE}
      />
      <Heading>{profile?.displayName ?? t("profile.ownTitle")}</Heading>
    </View>
  );
}

export function OwnProfileScreen() {
  const { t } = useTranslation();
  const profile = useProfile();

  if (profile.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (profile.isError)
    return (
      <ErrorView error={profile.error} onRetry={() => void profile.refetch()} />
    );
  return (
    <Screen>
      <Header profile={profile.data.profile} />
      {profile.data.profile !== null && (
        <ProfileTexts details={profile.data.profile} />
      )}
      <GymAndLevels />
      <EditActions />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "center", gap: space[3] },
});
