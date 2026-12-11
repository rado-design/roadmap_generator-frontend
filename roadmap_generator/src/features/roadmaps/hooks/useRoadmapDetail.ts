import { useQuery } from "@tanstack/react-query";
import { getRoadmapDetail } from "../api/getRoadmapDetail";
import { roadmapKeys } from "../queryKeys";

export function useRoadmapDetail(roadmapId: number | null) {
  return useQuery({
    queryKey: roadmapKeys.detail(roadmapId),
    queryFn: () => {
      if (roadmapId === null) throw new Error("Identifiant de roadmap invalide.");
      return getRoadmapDetail(roadmapId);
    },
    enabled: roadmapId !== null,
  });
}
