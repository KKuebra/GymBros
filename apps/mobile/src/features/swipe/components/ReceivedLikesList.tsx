import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { space } from "@/shared/theme";
import { Button } from "@/shared/ui";
import type { ReceivedLike } from "../api/likes.api";
import type { Decision } from "../api/swipe.api";
import { LikedTile } from "./LikedTile";
import { LikesGrid } from "./LikesGrid";

type ReceivedLikesListProps = {
  readonly items: readonly ReceivedLike[];
  readonly busy: boolean;
  readonly error: unknown;
  readonly onDecide: (userId: string, decision: Decision) => void;
  readonly onOpen: (person: ReceivedLike) => void;
};

/** "Erhalten" as a photo grid: "Zusagen" accepts a request, "Nicht jetzt" hides it. */
export function ReceivedLikesList({
  items,
  busy,
  error,
  onDecide,
  onOpen,
}: ReceivedLikesListProps) {
  const { t } = useTranslation();
  return (
    <LikesGrid
      items={items}
      count={t("likes.received.count", { count: items.length })}
      countRest={t("likes.received.wants", { count: items.length })}
      error={error}
      renderTile={(person) => (
        <LikedTile
          person={person}
          onOpen={() => onOpen(person)}
          footer={
            <DecideButtons
              busy={busy}
              onDecide={(decision) => onDecide(person.userId, decision)}
            />
          }
        />
      )}
    />
  );
}

type DecideButtonsProps = {
  readonly busy: boolean;
  readonly onDecide: (decision: Decision) => void;
};

function DecideButtons({ busy, onDecide }: DecideButtonsProps) {
  const { t } = useTranslation();
  return (
    <>
      <Button
        label={t("likes.received.likeBack")}
        disabled={busy}
        onPress={() => onDecide("like")}
        style={styles.button}
      />
      <Button
        label={t("likes.received.skip")}
        variant="secondary"
        disabled={busy}
        onPress={() => onDecide("skip")}
        style={styles.button}
      />
    </>
  );
}

const styles = StyleSheet.create({
  // Narrow side padding: the button is less than half a screen wide.
  button: { paddingHorizontal: space[2] },
});
