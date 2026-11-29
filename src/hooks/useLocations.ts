import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import type { Location } from "../types";

export const LOCATIONS_KEY = ["locations"] as const;
export const POLL_MS = 3000; // brief requires changes visible within 5s

export function useLocations() {
  return useQuery({
    queryKey: LOCATIONS_KEY,
    queryFn: () => api<Location[]>("/api/locations/"),
    refetchInterval: POLL_MS, // pauses automatically while the tab is hidden
  });
}