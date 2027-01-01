import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAssessments } from "@/features/level-form";
import { CoverPhoto, ProfilePhoto, useProfile } from "@/features/profile";
import type { Photo, SportLevel } from "@/shared/api";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import { Button, StateView } from "@/shared/ui";
import { useMatch } from "../hooks/useMatches";
import { sharedSports } from "../model/shared-sports";

const PHOTO_SIZE = 124;
const RING = 4;
const BLUR = 20;

/** Variant A match dialog: blurred partner photo, both faces, "LET'S TRAIN!". */
export function MatchFoundScreen() {
  const { t } = useTranslation();
  const { matchId = "" } = useLocalSearchParams<{ matchId?: string }>();
  const partner = useMatch(matchId).data?.partner;
  const me = useProfile().data?.profile;

  if (partner === undefined)
    return <StateView kind="loading" message={t("common.loading")} />;

  return (
    <View style={styles.screen}>
      <CoverPhoto
        name={partner.displayName}
        photo={partner.photo}
        blurRadius={BLUR}
      />
      <View style={styles.dim} />
      <SafeAreaView style={styles.column}>
        <PhotoPair
          me={{
            name: me?.displayName ?? t("match.chat.me"),
            photo: me?.photo ?? null,
          }}
          partner={{ name: partner.displayName, photo: partner.photo }}
        />
        <Text style={styles.title} accessibilityRole="header">
          {t("match.found.title")}
        </Text>
        <Text style={styles.text}>
          {t("match.found.textStart")}
          <Text style={styles.name}>{partner.displayName}</Text>
          {t("match.found.textEnd")}
        </Text>
        <SharedSportsLine ratings={partner.ratings} />
        <MatchActions matchId={matchId} />
      </SafeAreaView>
    </View>
  );
}

type SharedSportsLineProps = { readonly ratings: readonly SportLevel[] };

/** "Ihr trainiert beide: …"; hidden without a common sport or own level data. */
function SharedSportsLine({ ratings }: SharedSportsLineProps) {
  const { t } = useTranslation();
  const own = useAssessments().data?.assessments ?? [];
  const sports = sharedSports(ratings, own);
  if (sports.length === 0) return null;
  return (
    <Text style={styles.text}>
      {t("match.found.sport", { sport: sports.join(", ") })}
    </Text>
  );
}

/** One yellow action (write), one outline action (back to the deck). */
function MatchActions({ matchId }: { readonly matchId: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <>
      <Button
        label={t("match.found.write")}
        onPress={() => router.replace(`/chat/${matchId}`)}
        style={styles.button}
      />
      <Button
        label={t("match.found.keepSwiping")}
        variant="secondary"
        onPress={() => router.back()}
        style={styles.button}
      />
    </>
  );
}

type RingedPhotoProps = { readonly name: string; readonly photo: Photo | null };

/** Own photo and the partner's, overlapping. */
function PhotoPair({
  me,
  partner,
}: {
  readonly me: RingedPhotoProps;
  readonly partner: RingedPhotoProps;
}) {
  return (
    <View style={styles.pair}>
      <RingedPhoto {...me} />
      <View style={styles.overlap}>
        <RingedPhoto {...partner} />
      </View>
    </View>
  );
}

function RingedPhoto({ name, photo }: RingedPhotoProps) {
  return (
    <View style={styles.ring}>
      <ProfilePhoto
        name={name}
        photo={photo}
        size={PHOTO_SIZE}
        variant="full"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: color.overlay.dim },
  column: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    padding: space[5],
  },
  pair: { flexDirection: "row" },
  overlap: { marginLeft: -space[5] },
  ring: {
    borderRadius: radius.pill,
    borderWidth: RING,
    borderColor: color.accent.default,
  },
  title: {
    color: color.accent.default,
    fontSize: fontSize.matchTitle,
    fontWeight: fontWeight.black,
    fontStyle: "italic",
    lineHeight: fontSize.matchTitle * 0.95,
    textAlign: "center",
  },
  text: {
    color: color.text.primary,
    fontSize: fontSize.quote,
    lineHeight: fontSize.quote * 1.45,
    textAlign: "center",
  },
  name: { fontWeight: fontWeight.bold },
  button: { alignSelf: "stretch" },
});
