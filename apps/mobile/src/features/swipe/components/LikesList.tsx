import { useTranslation } from "react-i18next";
import { FlatList } from "react-native";
import { errorMessage } from "@/shared/lib";
import { BodyText } from "@/shared/ui";
import type { LikedPerson } from "../api/likes.api";
import { LikeRow } from "./LikeRow";

type LikesListProps = {
  readonly items: readonly LikedPerson[];
  readonly busy: boolean;
  readonly error: unknown;
  readonly onWithdraw: (person: LikedPerson) => void;
};

export function LikesList({ items, busy, error, onWithdraw }: LikesListProps) {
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
          <LikeRow
            person={item}
            busy={busy}
            onWithdraw={() => onWithdraw(item)}
          />
        )}
      />
    </>
  );
}
