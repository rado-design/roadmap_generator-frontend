/**
 * Factory des clés TanStack Query du domaine « roadmaps ».
 *
 * Règle : une invalidation doit cibler la clé la plus précise possible.
 * `invalidateQueries({ queryKey: ["roadmaps"] })` agit par préfixe et refetch
 * TOUTES les queries montées (detail, learner-profile, revisions, historiques
 * de chaque étape, listes...). À n'utiliser que pour un changement global.
 */
export const roadmapKeys = {
  all: ["roadmaps"] as const,
  // Préfixe de toutes les listes : ["roadmaps", "list", params]
  lists: () => ["roadmaps", "list"] as const,
  detail: (roadmapId: number | null) => ["roadmaps", "detail", roadmapId] as const,
  learnerProfile: (roadmapId: number | null) => ["roadmaps", "learner-profile", roadmapId] as const,
  revisions: (roadmapId: number | null) => ["roadmaps", "revisions", roadmapId] as const,
  // Préfixe des historiques de toutes les étapes d'une roadmap
  stepHistories: (roadmapId: number) => ["roadmaps", "step-adjustment-history", roadmapId] as const,
  stepHistory: (roadmapId: number, stepId: number) =>
    ["roadmaps", "step-adjustment-history", roadmapId, stepId] as const,
  // Utilisée par ResourcesPage (même valeur littérale)
  resourceFilterOptions: () => ["roadmaps", "resource-filter-options"] as const,
};
