import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { useProfile } from "@/features/profile";
import { space } from "@/shared/theme";
import { Button, ErrorView, Heading, Screen, StateView } from "@/shared/ui";
import type { OwnTrainingPost } from "../api/training-posts.api";
import { PostCard } from "../components/PostCard";
import { useConfirmDelete } from "../hooks/useConfirmDelete";
import { useOwnPosts } from "../hooks/useOwnPosts";
import { postDayLabel, postTimeOf } from "../model/post-time";

function OwnPostItem({ post }: { readonly post: OwnTrainingPost }) {
  const { t } = useTranslation();
  const profile = useProfile().data?.profile ?? null;
  const confirmDelete = useConfirmDelete(post.id);
  return (
    <PostCard
      name={profile?.displayName ?? t("community.you")}
      profilePhoto={profile?.photo ?? null}
      subtitle={`${postDayLabel(post.day)} · ${postTimeOf(post.createdAt)}`}
      photo={post.photo}
      caption={post.caption}
      onDelete={confirmDelete}
    />
  );
}

/** "Meine Bilder": own posts of all days, newest first. */
export function OwnPostsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const posts = useOwnPosts();

  if (posts.isPending)
    return <StateView kind="loading" message={t("common.loading")} />;
  if (posts.isError)
    return (
      <ErrorView error={posts.error} onRetry={() => void posts.refetch()} />
    );
  const items = posts.data.items;
  return (
    <Screen>
      <Button
        label={t("common.back")}
        variant="text"
        onPress={() => router.back()}
      />
      <Heading>{t("community.own.title")}</Heading>
      {items.length === 0 && (
        <StateView kind="empty" message={t("community.own.empty")} />
      )}
      <View style={styles.list}>
        {items.map((post) => (
          <OwnPostItem key={post.id} post={post} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ list: { gap: space[4] } });
