import { useQuery } from "@tanstack/react-query";
import { getRoadmapLearnerProfile } from "../api/getRoadmapLearnerProfile";
import { roadmapKeys } from "../queryKeys";

export function useRoadmapLearnerProfile(roadmapId: number | null) {
  return useQuery({
    queryKey: roadmapKeys.learnerProfile(roadmapId),
    queryFn: () => {
      if (roadmapId === null) throw new Error("Identifiant de roadmap invalide.");
      return getRoadmapLearnerProfile(roadmapId);
    },
    enabled: roadmapId !== null,
  });
}
