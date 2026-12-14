import { useQuery } from "@tanstack/react-query";
import { fetchGyms } from "../api/gym-membership.api";

export function useGyms() {
  return useQuery({ queryKey: ["gyms"], queryFn: fetchGyms });
}
