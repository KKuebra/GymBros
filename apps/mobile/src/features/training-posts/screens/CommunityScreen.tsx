import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { space } from "@/shared/theme";
import {
  BodyText,
  Button,
  ErrorView,
  Heading,
  Screen,
  StateView,
} from "@/shared/ui";
import type { FeedPost } from "../api/training-posts.api";
import { LockedGate } from "../components/LockedGate";
import { PostCard } from "../components/PostCard";
import { PostComposer } from "../components/PostComposer";
import { useFeed } from "../hooks/useFeed";
import { useConfirmDelete } from "../hooks/useConfirmDelete";
import { postTimeOf } from "../model/post-time";

function FeedItem({ post }: { readonly post: FeedPost }) {
  const { t } = useTranslation();
  const confirmDelete = useConfirmDelete(post.id);
  return (
    <PostCard
      name={post.isOwn ? t("community.you") : post.author.displayName}
      profilePhoto={post.author.photo}
      subtitle={`${postTimeOf(post.createdAt)} · ${post.author.gymName}`}
      photo={post.photo}
      caption={post.caption}
      highlighted={post.isOwn}
      {...(post.isOwn ? { onDelete: confirmDelete } : {})}
    />
  );
}

/** "Community": today's photos, unlocked by posting your own (BeReal style). */
export function CommunityScreen() {
  const { t } = useTranslation();
  const { feed, locked } = useFeed();

  if (feed.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (feed.isError && !locked)
    return (
      <ErrorView
        error={feed.error}
        message={t("community.loadError")}
        onRetry={() => void feed.refetch()}
      />
    );

  return (
    <Screen>
      <Heading>{t("community.title")}</Heading>
      <BodyText tone="secondary">{t("community.intro")}</BodyText>
      <PostComposer />
      {feed.isError ? (
        <LockedGate />
      ) : (
        <View style={styles.list}>
          {feed.data.items.map((post) => (
            <FeedItem key={post.id} post={post} />
          ))}
        </View>
      )}
      <Button
        label={t("community.refresh")}
        variant="text"
        onPress={() => void feed.refetch()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: space[4] } });
