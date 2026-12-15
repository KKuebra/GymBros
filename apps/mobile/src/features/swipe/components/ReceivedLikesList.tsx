import { FlatList } from "react-native";
import { BodyText } from "@/shared/ui";
import { errorMessage } from "@/shared/lib";
import { useTranslation } from "react-i18next";
import type { Decision } from "../api/swipe.api";
import type { ReceivedLike } from "../api/likes.api";
import { ReceivedLikeRow } from "./ReceivedLikeRow";

type ReceivedLikesListProps = {
  readonly items: readonly ReceivedLike[];
  readonly busy: boolean;
  readonly error: unknown;
  readonly onDecide: (userId: string, decision: Decision) => void;
};

export function ReceivedLikesList({
  items,
  busy,
  error,
  onDecide,
}: ReceivedLikesListProps) {
  const { t } = useTranslation();
  return (
    <>
      {error !== null && (
        <BodyText tone="error">{errorMessage(error, t)}</BodyText>
      )}
      <FlatList
        data={items}
        keyExtractor={(item) => item.userId}
        renderItem={({ item }) => (
          <ReceivedLikeRow
            person={item}
            busy={busy}
            onLikeBack={() => onDecide(item.userId, "like")}
            onSkip={() => onDecide(item.userId, "skip")}
          />
        )}
      />
    </>
  );
}
