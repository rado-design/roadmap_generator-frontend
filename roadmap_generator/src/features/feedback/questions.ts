import type {
  FeedbackActionable,
  FeedbackDevice,
  FeedbackHelpfulness,
  FeedbackLevel,
  FeedbackPreviousMethod,
  FeedbackRating,
  FeedbackUnderstanding,
  UserFeedbackCreate,
} from "./api/feedbackApi";

export type FeedbackSectionId = "profile" | "impression" | "value" | "ux" | "closing";

export interface FeedbackSectionMeta {
  id: FeedbackSectionId;
  title: string;
  description: string;
}

export const FEEDBACK_TEXT_MAX_LENGTH = 2000;

export const FEEDBACK_SECTIONS: FeedbackSectionMeta[] = [
  { id: "profile", title: "1. Ton profil", description: "Faisons rapidement connaissance." },
  { id: "impression", title: "2. Première impression", description: "Tes premiers instants sur l'application." },
  { id: "value", title: "3. Valeur perçue et qualité", description: "Ce que la roadmap t'apporte concrètement." },
  { id: "ux", title: "4. Expérience utilisateur", description: "Ton confort d'utilisation au quotidien." },
  { id: "closing", title: "5. Dernier mot", description: "Une dernière remarque avant de terminer." },
];

export interface ChoiceOption<T extends string = string> {
  value: T;
  label: string;
}

export type FeedbackQuestionField = keyof UserFeedbackCreate;

interface BaseFeedbackQuestion {
  number: number;
  field: FeedbackQuestionField;
  sectionId: FeedbackSectionId;
  prompt: string;
  optional?: boolean;
  helper?: string;
}

export interface TextFeedbackQuestion extends BaseFeedbackQuestion {
  kind: "text";
  placeholder: string;
}

export interface ChoiceFeedbackQuestion extends BaseFeedbackQuestion {
  kind: "choice";
  options: ChoiceOption[];
}

export interface RatingFeedbackQuestion extends BaseFeedbackQuestion {
  kind: "rating";
  minLabel: string;
  maxLabel: string;
  allowNotUsed?: boolean;
  notUsedLabel?: string;
}

export type FeedbackQuestion =
  | TextFeedbackQuestion
  | ChoiceFeedbackQuestion
  | RatingFeedbackQuestion;

export const FEEDBACK_QUESTIONS: FeedbackQuestion[] = [
  {
    number: 1,
    field: "goal",
    sectionId: "profile",
    kind: "text",
    prompt: "Que souhaitais-tu apprendre ou accomplir avec RoadmapAI ?",
    placeholder: "Ex. Maîtriser TypeScript, lancer un projet personnel, préparer une reconversion…",
  },
  {
    number: 2,
    field: "starting_level",
    sectionId: "profile",
    kind: "choice",
    prompt: "Quel était ton niveau de départ dans ce domaine ?",
    options: [
      { value: "beginner" satisfies FeedbackLevel, label: "Débutant" },
      { value: "intermediate" satisfies FeedbackLevel, label: "Intermédiaire" },
      { value: "advanced" satisfies FeedbackLevel, label: "Avancé" },
    ],
  },
  {
    number: 3,
    field: "understood_quickly",
    sectionId: "impression",
    kind: "choice",
    prompt: "As-tu compris rapidement le fonctionnement et l'objectif de RoadmapAI ?",
    options: [
      { value: "perfectly" satisfies FeedbackUnderstanding, label: "Oui, parfaitement" },
      { value: "mostly" satisfies FeedbackUnderstanding, label: "Globalement oui" },
      { value: "not_really" satisfies FeedbackUnderstanding, label: "Pas vraiment" },
      { value: "no" satisfies FeedbackUnderstanding, label: "Non" },
    ],
  },
  {
    number: 4,
    field: "ease_create",
    sectionId: "impression",
    kind: "rating",
    prompt: "J'ai trouvé facilement comment créer et utiliser une roadmap.",
    minLabel: "Pas du tout d'accord",
    maxLabel: "Tout à fait d'accord",
  },
  {
    number: 5,
    field: "ease_features",
    sectionId: "impression",
    kind: "rating",
    prompt: "J'ai compris facilement comment utiliser les principales fonctionnalités.",
    minLabel: "Pas du tout d'accord",
    maxLabel: "Tout à fait d'accord",
  },
  {
    number: 6,
    field: "confusing_points",
    sectionId: "impression",
    kind: "text",
    optional: true,
    prompt: "Qu'est-ce qui t'a paru confus, compliqué ou peu intuitif ?",
    placeholder: "Partage ce qui t'a freiné ou surpris (facultatif)…",
  },
  {
    number: 7,
    field: "problem_solved",
    sectionId: "value",
    kind: "text",
    prompt: "Après avoir testé RoadmapAI, quel problème penses-tu que l'application pourrait t'aider à résoudre ?",
    placeholder: "Ex. Savoir par où commencer, structurer mes révisions, garder le cap…",
  },
  {
    number: 8,
    field: "previous_method",
    sectionId: "value",
    kind: "choice",
    prompt: "Comment gérais-tu cet objectif avant RoadmapAI ?",
    options: [
      { value: "notion" satisfies FeedbackPreviousMethod, label: "Notion" },
      { value: "trello" satisfies FeedbackPreviousMethod, label: "Trello" },
      { value: "notes" satisfies FeedbackPreviousMethod, label: "Documents / notes personnelles" },
      { value: "other_tool" satisfies FeedbackPreviousMethod, label: "Autre outil" },
      { value: "none" satisfies FeedbackPreviousMethod, label: "Aucune méthode particulière" },
    ],
  },
  {
    number: 9,
    field: "could_help",
    sectionId: "value",
    kind: "choice",
    prompt: "Après avoir testé RoadmapAI, penses-tu que l'application pourrait réellement t'aider à atteindre ton objectif ?",
    options: [
      { value: "certainly" satisfies FeedbackHelpfulness, label: "Oui, certainement" },
      { value: "probably" satisfies FeedbackHelpfulness, label: "Probablement" },
      { value: "maybe" satisfies FeedbackHelpfulness, label: "Peut-être, je ne suis pas encore convaincu" },
      { value: "no" satisfies FeedbackHelpfulness, label: "Non, pas vraiment" },
    ],
  },
  {
    number: 10,
    field: "roadmap_fit",
    sectionId: "value",
    kind: "rating",
    prompt: "La roadmap générée correspondait à mon objectif.",
    minLabel: "Pas du tout d'accord",
    maxLabel: "Tout à fait d'accord",
  },
  {
    number: 11,
    field: "steps_realistic",
    sectionId: "value",
    kind: "rating",
    prompt: "Les étapes étaient réalistes et bien ordonnées.",
    minLabel: "Pas du tout d'accord",
    maxLabel: "Tout à fait d'accord",
  },
  {
    number: 12,
    field: "resources_relevant",
    sectionId: "value",
    kind: "rating",
    prompt: "Les ressources proposées étaient pertinentes.",
    minLabel: "Pas du tout d'accord",
    maxLabel: "Tout à fait d'accord",
  },
  {
    number: 13,
    field: "actionable",
    sectionId: "value",
    kind: "choice",
    prompt: "La roadmap m'a permis de savoir concrètement quoi faire ensuite.",
    options: [
      { value: "completely" satisfies FeedbackActionable, label: "Oui, complètement" },
      { value: "partially" satisfies FeedbackActionable, label: "Partiellement" },
      { value: "not_really" satisfies FeedbackActionable, label: "Pas vraiment" },
    ],
  },
  {
    number: 14,
    field: "missing_points",
    sectionId: "value",
    kind: "text",
    optional: true,
    prompt: "Qu'est-ce qui manquait ou était inadapté dans la roadmap ?",
    placeholder: "Dis-nous ce qui pourrait être plus précis ou mieux adapté (facultatif)…",
  },
  {
    number: 15,
    field: "progress_clarity",
    sectionId: "ux",
    kind: "rating",
    prompt: "Je comprenais facilement où j'en étais dans ma roadmap.",
    minLabel: "Pas du tout d'accord",
    maxLabel: "Tout à fait d'accord",
    allowNotUsed: true,
    notUsedLabel: "Pas encore utilisé",
  },
  {
    number: 16,
    field: "device",
    sectionId: "ux",
    kind: "choice",
    prompt: "Quel appareil as-tu principalement utilisé ?",
    options: [
      { value: "mobile" satisfies FeedbackDevice, label: "Mobile" },
      { value: "desktop" satisfies FeedbackDevice, label: "Desktop" },
      { value: "both" satisfies FeedbackDevice, label: "Les deux" },
    ],
  },
  {
    number: 17,
    field: "top_improvement",
    sectionId: "ux",
    kind: "text",
    prompt: "Quelle amélioration ou fonctionnalité aurait le plus amélioré ton expérience ?",
    placeholder: "L'idée ou l'amélioration qui ferait la plus grande différence pour toi…",
  },
  {
    number: 18,
    field: "other_remarks",
    sectionId: "closing",
    kind: "text",
    optional: true,
    prompt: "As-tu une autre remarque ou suggestion concernant RoadmapAI ?",
    placeholder: "Un dernier mot, un bug repéré ou un encouragement (facultatif)…",
  },
];

export interface FeedbackDraft {
  goal: string;
  starting_level?: FeedbackLevel;
  understood_quickly?: FeedbackUnderstanding;
  ease_create?: FeedbackRating;
  ease_features?: FeedbackRating;
  confusing_points: string;
  problem_solved: string;
  previous_method?: FeedbackPreviousMethod;
  could_help?: FeedbackHelpfulness;
  roadmap_fit?: FeedbackRating;
  steps_realistic?: FeedbackRating;
  resources_relevant?: FeedbackRating;
  actionable?: FeedbackActionable;
  missing_points: string;
  /** `undefined` = pas encore répondu ; `null` = « Pas encore utilisé ». */
  progress_clarity?: FeedbackRating | null;
  device?: FeedbackDevice;
  top_improvement: string;
  other_remarks: string;
}

export function createEmptyFeedbackDraft(): FeedbackDraft {
  return {
    goal: "",
    confusing_points: "",
    problem_solved: "",
    missing_points: "",
    top_improvement: "",
    other_remarks: "",
  };
}

export function isQuestionAnswered(question: FeedbackQuestion, draft: FeedbackDraft): boolean {
  if (question.optional) return true;
  if (question.kind === "text") {
    const value = draft[question.field] as string;
    return value.trim().length > 0 && value.trim().length <= FEEDBACK_TEXT_MAX_LENGTH;
  }
  if (question.field === "progress_clarity") {
    return draft.progress_clarity !== undefined;
  }
  return draft[question.field] !== undefined;
}

export function toFeedbackPayload(draft: FeedbackDraft): UserFeedbackCreate {
  const optionalText = (value: string) => {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  };

  return {
    goal: draft.goal.trim(),
    starting_level: draft.starting_level!,
    understood_quickly: draft.understood_quickly!,
    ease_create: draft.ease_create!,
    ease_features: draft.ease_features!,
    confusing_points: optionalText(draft.confusing_points),
    problem_solved: draft.problem_solved.trim(),
    previous_method: draft.previous_method!,
    could_help: draft.could_help!,
    roadmap_fit: draft.roadmap_fit!,
    steps_realistic: draft.steps_realistic!,
    resources_relevant: draft.resources_relevant!,
    actionable: draft.actionable!,
    missing_points: optionalText(draft.missing_points),
    progress_clarity: draft.progress_clarity ?? null,
    device: draft.device!,
    top_improvement: draft.top_improvement.trim(),
    other_remarks: optionalText(draft.other_remarks),
  };
}
