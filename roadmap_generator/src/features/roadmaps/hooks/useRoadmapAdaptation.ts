import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adaptRoadmap, undoAdaptedStep, undoRoadmapAdaptation } from "../api/adaptRoadmap";
import { roadmapKeys } from "../queryKeys";

// Une adaptation peut réécrire plusieurs étapes : l'invalidation large est justifiée ici
// (detail, profil, révisions, historiques de toutes les étapes), mais sans le préfixe ["roadmaps"] global.
async function invalidateAdaptationQueries(queryClient: ReturnType<typeof useQueryClient>, roadmapId: number) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: roadmapKeys.detail(roadmapId), exact: true }),
    queryClient.invalidateQueries({ queryKey: roadmapKeys.learnerProfile(roadmapId), exact: true }),
    queryClient.invalidateQueries({ queryKey: roadmapKeys.revisions(roadmapId), exact: true }),
    queryClient.invalidateQueries({ queryKey: roadmapKeys.stepHistories(roadmapId) }),
    queryClient.invalidateQueries({ queryKey: roadmapKeys.lists() }),
    queryClient.invalidateQueries({ queryKey: roadmapKeys.resourceFilterOptions() }),
    queryClient.invalidateQueries({ queryKey: ["resources"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
  ]);
}

export function useAdaptRoadmap(roadmapId: number) {
  const queryClient = useQueryClient();
  const detailKey = roadmapKeys.detail(roadmapId);

  return useMutation({
    mutationFn: ({ instruction, onEvent }: {
      instruction?: string;
      onEvent: Parameters<typeof adaptRoadmap>[2];
    }) => adaptRoadmap(roadmapId, instruction, onEvent),
    onSuccess: (roadmap) => queryClient.setQueryData(detailKey, roadmap),
    onSettled: async () => {
      await Promise.all([
        invalidateAdaptationQueries(queryClient, roadmapId),
        queryClient.invalidateQueries({ queryKey: ["users", "me", "usage"] }),
      ]);
    },
  });
}

export function useUndoRoadmapAdaptation(roadmapId: number) {
  const queryClient = useQueryClient();
  const detailKey = roadmapKeys.detail(roadmapId);

  return useMutation({
    mutationFn: () => undoRoadmapAdaptation(roadmapId),
    onSuccess: (roadmap) => queryClient.setQueryData(detailKey, roadmap),
    onSettled: async () => invalidateAdaptationQueries(queryClient, roadmapId),
  });
}

export function useUndoAdaptedStep(roadmapId: number) {
  const queryClient = useQueryClient();
  const detailKey = roadmapKeys.detail(roadmapId);

  return useMutation({
    mutationFn: (createdStepId: number) => undoAdaptedStep(roadmapId, createdStepId),
    onSuccess: (roadmap) => queryClient.setQueryData(detailKey, roadmap),
    onSettled: async () => invalidateAdaptationQueries(queryClient, roadmapId),
  });
}
