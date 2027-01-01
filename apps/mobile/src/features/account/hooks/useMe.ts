import { useQuery } from "@tanstack/react-query";
import { fetchMe } from "../api/account.api";

export const ME_KEY = ["me"] as const;

export function useMe(enabled = true) {
  return useQuery({ queryKey: ME_KEY, queryFn: fetchMe, enabled });
}
