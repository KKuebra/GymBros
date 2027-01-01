import { useTranslation } from "react-i18next";
import { RoundButton } from "@/shared/ui";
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

/** "Mich geliked" as a photo grid: ✕ hides the person, ✓ likes back (match). */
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
          actions={
            <DecideButtons
              name={person.displayName}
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
  readonly name: string;
  readonly busy: boolean;
  readonly onDecide: (decision: Decision) => void;
};

function DecideButtons({ name, busy, onDecide }: DecideButtonsProps) {
  const { t } = useTranslation();
  return (
    <>
      <RoundButton
        icon="close"
        label={t("likes.received.skipOf", { name })}
        variant="nope"
        size="s"
        disabled={busy}
        onPress={() => onDecide("skip")}
      />
      <RoundButton
        icon="checkmark"
        label={t("likes.received.likeBackOf", { name })}
        variant="like"
        size="s"
        disabled={busy}
        onPress={() => onDecide("like")}
      />
    </>
  );
}
