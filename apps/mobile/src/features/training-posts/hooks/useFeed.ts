import { useQuery } from "@tanstack/react-query";
import { fetchFeed } from "../api/training-posts.api";
import { isFeedLocked } from "../model/feed-state";

export const FEED_KEY = ["training-posts", "feed"] as const;

/** The locked state is an expected answer, not a failure worth retrying. */
export function useFeed() {
  const feed = useQuery({
    queryKey: FEED_KEY,
    queryFn: fetchFeed,
    retry: (count, error) => !isFeedLocked(error) && count < 1,
  });
  return { feed, locked: isFeedLocked(feed.error) };
}
