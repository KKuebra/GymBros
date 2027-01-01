import { useTranslation } from "react-i18next";
import { StyleSheet } from "react-native";
import { space } from "@/shared/theme";
import { Button, StatusPill } from "@/shared/ui";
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

/** "Gesendet" as a photo grid: each request with its status and the withdraw action. */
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
      countRest={t("likes.sent.fromYou")}
      error={error}
      renderTile={(person) => (
        <LikedTile
          person={person}
          onOpen={() => onOpen(person)}
          footer={
            <>
              <StatusPill
                label={t(person.matched ? "likes.matched" : "likes.waiting")}
                tone={person.matched ? "success" : "neutral"}
              />
              <Button
                label={t("likes.withdraw")}
                variant="secondary"
                disabled={busy}
                onPress={() => onWithdraw(person)}
                style={styles.button}
              />
            </>
          }
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  // Narrow side padding: the button is less than half a screen wide.
  button: { paddingHorizontal: space[2] },
});
