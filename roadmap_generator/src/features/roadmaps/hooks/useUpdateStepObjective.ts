import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateStepObjective, type StepObjectiveUpdate } from "../api/updateStepObjective";
import type { RoadmapDetail } from "../api/getRoadmapDetail";
import { roadmapKeys } from "../queryKeys";

interface UpdateObjectiveVariables {
  stepId: number;
  objectiveId: number;
  update: StepObjectiveUpdate;
}

function countCompletedSteps(steps: RoadmapDetail["steps"]) {
  return steps.filter((step) => step.progress.status === "done").length;
}

export function useUpdateStepObjective(roadmapId: number) {
  const queryClient = useQueryClient();
  const queryKey = roadmapKeys.detail(roadmapId);

  return useMutation({
    mutationFn: ({ stepId, objectiveId, update }: UpdateObjectiveVariables) =>
      updateStepObjective(roadmapId, stepId, objectiveId, update),
    onMutate: async ({ stepId, objectiveId, update }) => {
      await queryClient.cancelQueries({ queryKey, exact: true });
      const previousRoadmap = queryClient.getQueryData<RoadmapDetail>(queryKey);
      if (previousRoadmap) {
        const steps = previousRoadmap.steps.map((step) => step.id !== stepId ? step : {
          ...step,
          objectives: step.objectives.map((objective) => objective.id !== objectiveId ? objective : {
            ...objective,
            ...(update.status ? { status: update.status, completed_at: update.status === "done" ? new Date().toISOString() : null } : {}),
            ...(update.note !== undefined ? { note: update.note } : {}),
          }),
          ...(update.status ? {
            completed_objectives: step.objectives.filter((objective) => objective.id === objectiveId
              ? update.status === "done"
              : objective.status === "done").length,
          } : {}),
        });
        queryClient.setQueryData<RoadmapDetail>(queryKey, {
          ...previousRoadmap,
          steps,
          completed_steps: countCompletedSteps(steps),
        });
      }
      return { previousRoadmap };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousRoadmap) queryClient.setQueryData(queryKey, context.previousRoadmap);
    },
    onSuccess: (result, { stepId }) => {
      const previousStatus = queryClient
        .getQueryData<RoadmapDetail>(queryKey)
        ?.steps.find((step) => step.id === stepId)?.progress.status;

      queryClient.setQueryData<RoadmapDetail>(queryKey, (current) => {
        if (!current) return current;
        const steps = current.steps.map((step) => step.id !== stepId ? step : {
          ...step,
          objectives: step.objectives.map((objective) => objective.id === result.id ? result : objective),
          progress: result.step_progress,
          completed_objectives: result.completed_objectives,
          total_objectives: result.total_objectives,
        });
        return { ...current, steps, completed_steps: countCompletedSteps(steps) };
      });

      // Le statut de l'étape peut basculer automatiquement (ex. tous les objectifs cochés) :
      // dans ce cas seulement, l'historique de CETTE étape (can_undo) peut changer.
      if (previousStatus !== undefined && previousStatus !== result.step_progress.status) {
        void queryClient.invalidateQueries({ queryKey: roadmapKeys.stepHistory(roadmapId, stepId), exact: true });
      }
    },
    onSettled: async () => {
      await Promise.all([
        // detail uniquement (exact) : ne touche ni learner-profile, ni revisions, ni les historiques d'étapes
        queryClient.invalidateQueries({ queryKey, exact: true }),
        queryClient.invalidateQueries({ queryKey: roadmapKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
      ]);
    },
  });
}
