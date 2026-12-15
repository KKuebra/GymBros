import { useTranslation } from "react-i18next";
import { Modal, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CoverPhoto } from "@/features/profile";
import { color, space } from "@/shared/theme";
import { PhotoScrim, RoundButton } from "@/shared/ui";
import type { DeckCard, Decision } from "../api/swipe.api";
import { CardInfo } from "./CardInfo";
import { DecisionButtons } from "./DecisionButtons";
import {
  GoalSection,
  LevelSection,
  SeekingSection,
  StrengthSection,
} from "./ProfileSections";

type ProfileDetailProps = {
  /** The person to show; `undefined` keeps the dialog closed. */
  readonly card: DeckCard | undefined;
  readonly onClose: () => void;
  /** ✕ / ✓ at the bottom; left out where there is nothing to decide (own likes). */
  readonly onDecide?: (decision: Decision) => void;
};

const HERO_HEIGHT = 470;
const ACTION_BAR_SPACE = 110;

/** Full profile over everything: hero photo with the info block, then all sections. */
export function ProfileDetail({ card, onClose, onDecide }: ProfileDetailProps) {
  return (
    <Modal
      visible={card !== undefined}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      {card !== undefined && (
        <DetailContent card={card} onClose={onClose} onDecide={onDecide} />
      )}
    </Modal>
  );
}

function DetailContent({
  card,
  onClose,
  onDecide,
}: ProfileDetailProps & { readonly card: DeckCard }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{
          paddingBottom: onDecide ? ACTION_BAR_SPACE : insets.bottom + space[4],
        }}
      >
        <Hero card={card} onClose={onClose} top={insets.top} />
        <View style={styles.body}>
          <SeekingSection details={card} />
          <StrengthSection text={card.strengthText} />
          <GoalSection goals={card.goals} />
          <LevelSection ratings={card.ratings} />
        </View>
      </ScrollView>
      {onDecide !== undefined && (
        <PhotoScrim variant="bar">
          <View style={{ paddingBottom: insets.bottom }}>
            <DecisionButtons
              name={card.displayName}
              disabled={false}
              onLike={() => onDecide("like")}
              onSkip={() => onDecide("skip")}
            />
          </View>
        </PhotoScrim>
      )}
    </View>
  );
}

type HeroProps = {
  readonly card: DeckCard;
  readonly onClose: () => void;
  readonly top: number;
};

function Hero({ card, onClose, top }: HeroProps) {
  const { t } = useTranslation();
  return (
    <View style={[styles.hero, { height: HERO_HEIGHT + top }]}>
      <CoverPhoto name={card.displayName} photo={card.photo} />
      <PhotoScrim variant="hero">
        <View style={styles.heroInfo}>
          <CardInfo card={card} mode="hero" />
        </View>
      </PhotoScrim>
      <View style={[styles.close, { top: top + space[3] }]}>
        <RoundButton
          icon="chevron-down"
          label={t("swipe.detail.close")}
          variant="onPhotoDark"
          size="s"
          onPress={onClose}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg.default },
  hero: { overflow: "hidden", backgroundColor: color.surface.default },
  heroInfo: { paddingHorizontal: space[4], paddingBottom: space[4] },
  close: { position: "absolute", right: space[3] },
  body: { gap: space[5], padding: space[4] },
});
