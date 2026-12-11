import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setRoadmapArchived } from "../api/setRoadmapArchived";
import { roadmapKeys } from "../queryKeys";

export function useSetRoadmapArchived() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ roadmapId, archived }: { roadmapId: number; archived: boolean }) =>
      setRoadmapArchived(roadmapId, archived),
    onSettled: async (_result, _error, { roadmapId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: roadmapKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: roadmapKeys.detail(roadmapId), exact: true }),
        queryClient.invalidateQueries({ queryKey: roadmapKeys.resourceFilterOptions() }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
      ]);
    },
  });
}
