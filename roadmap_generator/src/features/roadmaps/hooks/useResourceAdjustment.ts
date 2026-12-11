import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { RoadmapDetail } from "../api/getRoadmapDetail";
import {
  acceptResourceAdjustment,
  proposeResourceAdjustment,
  rejectResourceAdjustment,
} from "../api/resourceAdjustments";
import { roadmapKeys } from "../queryKeys";

export function useProposeResourceAdjustment(roadmapId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ stepId, instruction }: { stepId: number; instruction?: string }) =>
      proposeResourceAdjustment(roadmapId, stepId, instruction),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["users", "me", "usage"] }),
  });
}

interface DecideResourceAdjustmentVariables {
  stepId: number;
  adjustmentId: number;
  decision: "accept" | "reject";
}

export function useDecideResourceAdjustment(roadmapId: number) {
  const queryClient = useQueryClient();
  const detailKey = roadmapKeys.detail(roadmapId);

  return useMutation({
    mutationFn: async ({ stepId, adjustmentId, decision }: DecideResourceAdjustmentVariables) => {
      if (decision === "accept") {
        return acceptResourceAdjustment(roadmapId, stepId, adjustmentId);
      }
      await rejectResourceAdjustment(roadmapId, stepId, adjustmentId);
      return null;
    },
    onSuccess: (updatedStep) => {
      if (!updatedStep) return;
      queryClient.setQueryData<RoadmapDetail>(detailKey, (current) => {
        if (!current) return current;
        return {
          ...current,
          steps: current.steps.map((step) => step.id === updatedStep.id ? updatedStep : step),
        };
      });
    },
    onSettled: async (_result, _error, { stepId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: detailKey, exact: true }),
        // Seule l'étape concernée peut voir son historique changer
        queryClient.invalidateQueries({ queryKey: roadmapKeys.stepHistory(roadmapId, stepId), exact: true }),
        queryClient.invalidateQueries({ queryKey: roadmapKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
      ]);
    },
  });
}
