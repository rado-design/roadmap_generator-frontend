import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../../../shared/lib/authStore";
import { listRoadmaps } from "../../roadmaps/api/listRoadmaps";
import { roadmapKeys } from "../../roadmaps/queryKeys";
import { getFeedbackStatus } from "../api/feedbackApi";

export const feedbackKeys = {
  all: ["feedback"] as const,
  me: () => ["feedback", "me"] as const,
};

/**
 * Détermine si l'utilisateur peut voir et remplir le questionnaire d'avis :
 * 1) il n'a pas encore soumis son avis (`GET /feedback/me`),
 * 2) il a au moins une roadmap générée avec succès (`status === "ready"`).
 */
export function useFeedbackEligibility() {
  const authStatus = useAuthStore((state) => state.status);
  const isAuthenticated = authStatus === "authenticated";

  const statusQuery = useQuery({
    queryKey: feedbackKeys.me(),
    queryFn: getFeedbackStatus,
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });

  const readyRoadmapsQuery = useQuery({
    queryKey: [...roadmapKeys.lists(), "feedback-eligibility"] as const,
    queryFn: () => listRoadmaps({ limit: 1, offset: 0, status: "ready", archived: false }),
    enabled: isAuthenticated && statusQuery.data?.submitted === false,
    staleTime: 60 * 1000,
  });

  const hasSubmitted = statusQuery.data?.submitted === true;
  const hasCompletedGeneration = (readyRoadmapsQuery.data?.total ?? 0) > 0;
  const canShowFeedback =
    isAuthenticated &&
    statusQuery.data?.submitted === false &&
    hasCompletedGeneration;

  return {
    canShowFeedback,
    hasSubmitted,
    hasCompletedGeneration,
    isLoading: statusQuery.isLoading || (statusQuery.data?.submitted === false && readyRoadmapsQuery.isLoading),
  };
}
