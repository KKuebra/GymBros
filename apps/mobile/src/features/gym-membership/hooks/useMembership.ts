import { useQuery } from "@tanstack/react-query";
import { fetchMembership } from "../api/gym-membership.api";

export const MEMBERSHIP_KEY = ["gym-membership"] as const;

export function useMembership() {
  return useQuery({ queryKey: MEMBERSHIP_KEY, queryFn: fetchMembership });
}
