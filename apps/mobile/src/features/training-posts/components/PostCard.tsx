import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { ProfilePhoto } from "@/features/profile";
import type { Photo } from "@/shared/api";
import { color, fontSize, fontWeight, radius, space } from "@/shared/theme";
import { Button } from "@/shared/ui";
import type { PostPhoto } from "../api/training-posts.api";
import { PostImage } from "./PostImage";

type PostCardProps = {
  readonly name: string;
  readonly profilePhoto: Photo | null;
  /** Second line under the name, e.g. "14:32 · Demo Gym Mitte". */
  readonly subtitle: string;
  readonly photo: PostPhoto;
  readonly caption: string | null;
  readonly highlighted?: boolean;
  readonly onDelete?: () => void;
};

const AVATAR_SIZE = 40;

/** One training post in the BeReal style: author row, photo, optional caption. */
export function PostCard({
  name,
  profilePhoto,
  subtitle,
  photo,
  caption,
  highlighted = false,
  onDelete,
}: PostCardProps) {
  const { t } = useTranslation();
  return (
    <View style={[styles.card, highlighted && styles.highlighted]}>
      <View style={styles.head}>
        <ProfilePhoto name={name} photo={profilePhoto} size={AVATAR_SIZE} />
        <View style={styles.headText}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        {onDelete !== undefined && (
          <Button
            label={t("community.delete")}
            variant="text"
            onPress={onDelete}
          />
        )}
      </View>
      <PostImage photo={photo} label={t("community.photoOf", { name })} />
      {caption !== null && <Text style={styles.caption}>{caption}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: color.surface.default,
    borderRadius: radius.card,
    overflow: "hidden",
    paddingBottom: space[2],
  },
  highlighted: { borderWidth: 2, borderColor: color.accent.default },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    padding: space[3],
  },
  headText: { flex: 1 },
  name: {
    color: color.text.primary,
    fontSize: fontSize.body,
    fontWeight: fontWeight.semibold,
  },
  subtitle: { color: color.text.secondary, fontSize: fontSize.caption },
  caption: {
    color: color.text.primary,
    fontSize: fontSize.body,
    lineHeight: fontSize.body * 1.45,
    padding: space[3],
  },
});
