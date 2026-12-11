import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getStepAdjustmentHistory, restoreStepAdjustmentHistory } from "../api/stepAdjustmentHistory";
import { roadmapKeys } from "../queryKeys";

export const stepAdjustmentHistoryKey = roadmapKeys.stepHistory;

export function useStepAdjustmentHistory(roadmapId: number, stepId: number) {
  return useQuery({
    queryKey: roadmapKeys.stepHistory(roadmapId, stepId),
    queryFn: () => getStepAdjustmentHistory(roadmapId, stepId),
    enabled: roadmapId > 0 && stepId > 0,
  });
}

export function useRestoreStepAdjustmentHistory(roadmapId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ stepId, adjustmentId }: { stepId: number; adjustmentId: number }) =>
      restoreStepAdjustmentHistory(roadmapId, stepId, adjustmentId),
    onSuccess: async (_step, { stepId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: roadmapKeys.detail(roadmapId), exact: true }),
        // Seule l'étape restaurée voit son historique changer
        queryClient.invalidateQueries({ queryKey: roadmapKeys.stepHistory(roadmapId, stepId), exact: true }),
        queryClient.invalidateQueries({ queryKey: roadmapKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
      ]);
    },
  });
}
