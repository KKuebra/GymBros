import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ProfilePhoto } from "@/features/profile";
import { space } from "@/shared/theme";
import { BodyText, Button, Heading, Screen, StateView } from "@/shared/ui";
import { useMatch } from "../hooks/useMatches";

const PHOTO_SIZE = 200;

export function MatchFoundScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { matchId = "" } = useLocalSearchParams<{ matchId?: string }>();
  const match = useMatch(matchId);

  const partner = match.data?.partner;
  if (partner === undefined)
    return <StateView kind="loading" message={t("common.loading")} />;

  return (
    <Screen>
      <View style={{ alignItems: "center", gap: space[4] }}>
        <Heading>{t("match.found.title")}</Heading>
        <ProfilePhoto
          name={partner.displayName}
          photo={partner.photo}
          size={PHOTO_SIZE}
          variant="full"
        />
        <BodyText>
          {t("match.found.text", { name: partner.displayName })}
        </BodyText>
      </View>
      <Button
        label={t("match.found.write")}
        onPress={() => router.replace(`/chat/${matchId}`)}
      />
      <Button
        label={t("match.found.keepSwiping")}
        variant="secondary"
        onPress={() => router.back()}
      />
    </Screen>
  );
}
