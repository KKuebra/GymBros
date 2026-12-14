import { ProfilePhoto } from "@/features/profile";
import type { Photo } from "@/shared/api";

const AVATAR_SIZE = 48;

export function Avatar({
  name,
  photo,
}: {
  readonly name: string;
  readonly photo: Photo | null;
}) {
  return <ProfilePhoto name={name} photo={photo} size={AVATAR_SIZE} />;
}
