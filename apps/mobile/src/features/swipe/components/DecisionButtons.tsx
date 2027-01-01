import { useTranslation } from "react-i18next";
import { Animated, StyleSheet } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { space } from "@/shared/theme";
import { RoundButton } from "@/shared/ui";

type DecisionButtonsProps = {
  readonly name: string;
  readonly disabled: boolean;
  readonly onLike: () => void;
  readonly onSkip: () => void;
  /** Scale-up while the card is dragged toward a side (optional, deck only). */
  readonly likeStyle?: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
  readonly skipStyle?: Animated.WithAnimatedValue<StyleProp<ViewStyle>>;
};

/** Round buttons ✕ and ✓ with visible captions; the accessible name also says who. */
export function DecisionButtons({
  name,
  disabled,
  onLike,
  onSkip,
  likeStyle,
  skipStyle,
}: DecisionButtonsProps) {
  const { t } = useTranslation();
  return (
    <Animated.View style={styles.row}>
      <Animated.View style={skipStyle}>
        <RoundButton
          icon="close"
          label={t("swipe.skip", { name })}
          caption={t("swipe.skipCaption")}
          variant="nope"
          disabled={disabled}
          onPress={onSkip}
        />
      </Animated.View>
      <Animated.View style={likeStyle}>
        <RoundButton
          icon="checkmark"
          label={t("swipe.like", { name })}
          caption={t("swipe.likeCaption")}
          variant="like"
          disabled={disabled}
          onPress={onLike}
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 88,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 28,
    paddingVertical: space[2],
  },
});
