import { apiClient } from "../../../shared/lib/axios";

export type FeedbackLevel = "beginner" | "intermediate" | "advanced";
export type FeedbackUnderstanding = "perfectly" | "mostly" | "not_really" | "no";
export type FeedbackPreviousMethod = "notion" | "trello" | "notes" | "other_tool" | "none";
export type FeedbackHelpfulness = "certainly" | "probably" | "maybe" | "no";
export type FeedbackActionable = "completely" | "partially" | "not_really";
export type FeedbackDevice = "mobile" | "desktop" | "both";
export type FeedbackRating = 1 | 2 | 3 | 4 | 5;

export interface UserFeedbackCreate {
  goal: string;
  starting_level: FeedbackLevel;
  understood_quickly: FeedbackUnderstanding;
  ease_create: FeedbackRating;
  ease_features: FeedbackRating;
  confusing_points: string | null;
  problem_solved: string;
  previous_method: FeedbackPreviousMethod;
  could_help: FeedbackHelpfulness;
  roadmap_fit: FeedbackRating;
  steps_realistic: FeedbackRating;
  resources_relevant: FeedbackRating;
  actionable: FeedbackActionable;
  missing_points: string | null;
  progress_clarity: FeedbackRating | null;
  device: FeedbackDevice;
  top_improvement: string;
  other_remarks: string | null;
}

export interface FeedbackStatusOut {
  submitted: boolean;
  submitted_at: string | null;
}

/** Vérifie si l'utilisateur connecté a déjà soumis son avis. */
export async function getFeedbackStatus() {
  const response = await apiClient.get<FeedbackStatusOut>("api/v1/feedback/me");
  return response.data;
}

/** Enregistre les 18 réponses du questionnaire d'avis de l'utilisateur connecté. */
export async function submitFeedback(payload: UserFeedbackCreate) {
  const response = await apiClient.post<FeedbackStatusOut>("api/v1/feedback", payload);
  return response.data;
}
