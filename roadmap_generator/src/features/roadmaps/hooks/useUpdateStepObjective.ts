import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateStepObjective, type StepObjectiveUpdate } from "../api/updateStepObjective";
import type { RoadmapDetail } from "../api/getRoadmapDetail";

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
  const queryKey = ["roadmaps", "detail", roadmapId] as const;

  return useMutation({
    mutationFn: ({ stepId, objectiveId, update }: UpdateObjectiveVariables) =>
      updateStepObjective(roadmapId, stepId, objectiveId, update),
    onMutate: async ({ stepId, objectiveId, update }) => {
      await queryClient.cancelQueries({ queryKey });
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
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ["roadmaps"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
      ]);
    },
  });
}
