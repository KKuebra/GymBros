import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";
import type { ScrollViewInstance } from "react-native";
import { CoverPhoto } from "@/features/profile";
import { color, radius, space } from "@/shared/theme";
import { PhotoScrim, RoundButton } from "@/shared/ui";
import type { DeckCard } from "../api/swipe.api";
import { CardInfo } from "./CardInfo";
import { ProfileBody } from "./ProfileBody";

type DeckCardViewProps = {
  readonly card: DeckCard;
  /** Visible height of the card: the photo fills it, the full profile follows below. */
  readonly pageHeight: number;
  /** False while the card is swiped sideways, so the same drag does not scroll too. */
  readonly scrollEnabled: boolean;
};

// The ⓘ scrolls this share of the photo away: name and badges stay in view above the details.
const DETAILS_SCROLL_SHARE = 0.5;

/**
 * Variant A deck card that scrolls in place: the full-bleed photo with the info
 * on the dark scrim fills the first screen, the whole profile follows below.
 */
export function DeckCardView({
  card,
  pageHeight,
  scrollEnabled,
}: DeckCardViewProps) {
  const scroll = useRef<ScrollViewInstance>(null);
  const showDetails = () =>
    scroll.current?.scrollTo({
      y: pageHeight * DETAILS_SCROLL_SHARE,
      animated: true,
    });
  return (
    <View style={styles.card}>
      <ScrollView
        ref={scroll}
        scrollEnabled={scrollEnabled}
        showsVerticalScrollIndicator={false}
      >
        <CardPhoto
          card={card}
          height={pageHeight}
          onShowDetails={showDetails}
        />
        <View style={styles.details}>
          <ProfileBody card={card} />
        </View>
      </ScrollView>
    </View>
  );
}

type CardPhotoProps = {
  readonly card: DeckCard;
  readonly height: number;
  readonly onShowDetails: () => void;
};

/** First screen of the card: photo, info on the scrim, ⓘ bottom right. */
function CardPhoto({ card, height, onShowDetails }: CardPhotoProps) {
  const { t } = useTranslation();
  return (
    <View style={{ height }}>
      <CoverPhoto name={card.displayName} photo={card.photo} />
      <PhotoScrim variant="card">
        <View style={styles.info}>
          <CardInfo card={card} mode="card" />
        </View>
      </PhotoScrim>
      <View style={styles.infoButton}>
        <RoundButton
          icon="information-circle-outline"
          label={t("swipe.showDetails")}
          variant="onPhoto"
          size="s"
          onPress={onShowDetails}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: "hidden",
    borderRadius: radius.card,
    backgroundColor: color.surface.default,
  },
  info: {
    paddingLeft: space[4],
    paddingRight: space[8],
    paddingBottom: space[4],
  },
  infoButton: { position: "absolute", right: 14, bottom: space[4] },
  details: { backgroundColor: color.bg.default },
});
