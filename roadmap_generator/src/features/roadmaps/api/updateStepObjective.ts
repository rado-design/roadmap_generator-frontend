import { apiClient } from "../../../shared/lib/axios";
import type { RoadmapStep, StepObjective, StepObjectiveStatus } from "./getRoadmapDetail";

export interface StepObjectiveUpdate {
  status?: StepObjectiveStatus;
  note?: string | null;
}

export interface StepObjectiveUpdateResponse extends StepObjective {
  step_progress: RoadmapStep["progress"];
  completed_objectives: number;
  total_objectives: number;
}

export async function updateStepObjective(
  roadmapId: number,
  stepId: number,
  objectiveId: number,
  update: StepObjectiveUpdate,
) {
  const response = await apiClient.put<StepObjectiveUpdateResponse>(
    `api/v1/roadmaps/${roadmapId}/steps/${stepId}/objectives/${objectiveId}`,
    update,
  );
  return response.data;
}
