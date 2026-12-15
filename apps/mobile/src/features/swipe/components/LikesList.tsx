import { useTranslation } from "react-i18next";
import { RoundButton } from "@/shared/ui";
import type { LikedPerson } from "../api/likes.api";
import { LikedTile } from "./LikedTile";
import { LikesGrid } from "./LikesGrid";

type LikesListProps = {
  readonly items: readonly LikedPerson[];
  readonly busy: boolean;
  readonly error: unknown;
  readonly onWithdraw: (person: LikedPerson) => void;
  readonly onOpen: (person: LikedPerson) => void;
};

/** "Von mir geliked" as a photo grid; a match is marked, ✕ withdraws the like. */
export function LikesList({
  items,
  busy,
  error,
  onWithdraw,
  onOpen,
}: LikesListProps) {
  const { t } = useTranslation();
  return (
    <LikesGrid
      items={items}
      count={t("likes.sent.count", { count: items.length })}
      countRest={t("likes.sent.liked")}
      error={error}
      renderTile={(person) => (
        <LikedTile
          person={person}
          onOpen={() => onOpen(person)}
          badge={person.matched ? t("likes.matched") : undefined}
          actions={
            <RoundButton
              icon="close"
              label={t("likes.withdrawOf", { name: person.displayName })}
              variant="nope"
              size="s"
              disabled={busy}
              onPress={() => onWithdraw(person)}
            />
          }
        />
      )}
    />
  );
}
