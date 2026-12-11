import { useQuery } from "@tanstack/react-query";
import { listRoadmapRevisions } from "../api/listRoadmapRevisions";
import { roadmapKeys } from "../queryKeys";

export function useRoadmapRevisions(roadmapId: number | null) {
  return useQuery({
    queryKey: roadmapKeys.revisions(roadmapId),
    queryFn: () => {
      if (roadmapId === null) throw new Error("Identifiant de roadmap invalide.");
      return listRoadmapRevisions(roadmapId);
    },
    enabled: roadmapId !== null,
  });
}
