import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Icon } from "../../../shared/components/Icon";
import type { ApiError } from "../../../shared/types";
import { submitFeedback, type FeedbackRating, type FeedbackStatusOut } from "../api/feedbackApi";
import { feedbackKeys } from "../hooks/useFeedbackEligibility";
import { useFeedbackModalStore } from "../hooks/useFeedbackModalStore";
import {
  FEEDBACK_QUESTIONS,
  FEEDBACK_SECTIONS,
  FEEDBACK_TEXT_MAX_LENGTH,
  createEmptyFeedbackDraft,
  isQuestionAnswered,
  toFeedbackPayload,
  type FeedbackDraft,
} from "../questions";
import styles from "./FeedbackSurveyDialog.module.scss";

const RATING_VALUES: FeedbackRating[] = [1, 2, 3, 4, 5];

function getSubmitErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Impossible d'envoyer votre avis pour le moment. Réessayez.";
}

export function FeedbackSurveyDialog() {
  const isOpen = useFeedbackModalStore((state) => state.isOpen);
  const close = useFeedbackModalStore((state) => state.close);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const queryClient = useQueryClient();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [draft, setDraft] = useState<FeedbackDraft>(() => createEmptyFeedbackDraft());
  const [validationError, setValidationError] = useState<string>();
  const [isSubmittedView, setIsSubmittedView] = useState(false);

  const currentQuestion = FEEDBACK_QUESTIONS[currentIndex];
  const currentSection = useMemo(
    () => FEEDBACK_SECTIONS.find((section) => section.id === currentQuestion.sectionId) ?? FEEDBACK_SECTIONS[0],
    [currentQuestion.sectionId],
  );
  const currentSectionIndex = FEEDBACK_SECTIONS.findIndex((section) => section.id === currentQuestion.sectionId);

  const sectionProgress = useMemo(() => {
    return FEEDBACK_SECTIONS.map((section, sectionIdx) => {
      if (isSubmittedView || sectionIdx < currentSectionIndex) return 100;
      if (sectionIdx > currentSectionIndex) return 0;
      const sectionQuestions = FEEDBACK_QUESTIONS.filter((question) => question.sectionId === section.id);
      const posInSection = sectionQuestions.findIndex((question) => question.number === currentQuestion.number);
      return Math.round(((posInSection + 1) / sectionQuestions.length) * 100);
    });
  }, [currentQuestion.number, currentSectionIndex, isSubmittedView]);

  const submitMutation = useMutation({
    mutationFn: submitFeedback,
    onSuccess: (status) => {
      queryClient.setQueryData<FeedbackStatusOut>(feedbackKeys.me(), status);
      setIsSubmittedView(true);
      setValidationError(undefined);
    },
    onError: (error: unknown) => {
      const apiError = error as ApiError | undefined;
      if (apiError?.status === 409) {
        queryClient.setQueryData<FeedbackStatusOut>(feedbackKeys.me(), {
          submitted: true,
          submitted_at: new Date().toISOString(),
        });
        setIsSubmittedView(true);
        setValidationError(undefined);
        return;
      }
      setValidationError(getSubmitErrorMessage(error));
    },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [isOpen]);

  const handleClose = () => {
    if (submitMutation.isPending) return;
    close();
    if (isSubmittedView) {
      setIsSubmittedView(false);
      setCurrentIndex(0);
      setDraft(createEmptyFeedbackDraft());
      setValidationError(undefined);
      submitMutation.reset();
    }
  };

  const canContinue = isQuestionAnswered(currentQuestion, draft);
  const isLastQuestion = currentIndex === FEEDBACK_QUESTIONS.length - 1;

  const handlePrevious = () => {
    if (submitMutation.isPending || currentIndex === 0) return;
    setValidationError(undefined);
    setCurrentIndex((index) => Math.max(0, index - 1));
  };

  const handleNextOrSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitMutation.isPending) return;

    if (!canContinue) {
      setValidationError("Merci de répondre à cette question avant de continuer.");
      return;
    }

    setValidationError(undefined);
    if (!isLastQuestion) {
      setCurrentIndex((index) => Math.min(FEEDBACK_QUESTIONS.length - 1, index + 1));
      return;
    }

    submitMutation.mutate(toFeedbackPayload(draft));
  };

  const updateChoice = (value: string) => {
    setValidationError(undefined);
    setDraft((prev) => ({ ...prev, [currentQuestion.field]: value }));
  };

  const updateRating = (value: FeedbackRating | null) => {
    setValidationError(undefined);
    setDraft((prev) => ({ ...prev, [currentQuestion.field]: value }));
  };

  const updateText = (value: string) => {
    setValidationError(undefined);
    setDraft((prev) => ({ ...prev, [currentQuestion.field]: value }));
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${dialogId}-title`}
      aria-describedby={`${dialogId}-subtitle`}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div className={styles.shell}>
        <header className={styles.topHeader}>
          <div className={styles.brandRow}>
            <span className={styles.brand}>RoadmapAI</span>
            <button
              type="button"
              className={styles.closeButton}
              aria-label="Fermer le questionnaire"
              disabled={submitMutation.isPending}
              onClick={handleClose}
            >
              <Icon name="close" />
            </button>
          </div>
          <h2 id={`${dialogId}-title`}>Ton avis compte !</h2>
          <p id={`${dialogId}-subtitle`} className={styles.subtitle}>
            Tu viens de découvrir RoadmapAI. Nous aimerions connaître ton ressenti pour améliorer ton expérience.
          </p>
        </header>

        {isSubmittedView ? (
          <div className={styles.thankYouCard} role="status" aria-live="polite">
            <span className={styles.thankYouIcon} aria-hidden="true">
              <Icon name="check_circle" />
            </span>
            <h3>Merci pour ton retour !</h3>
            <p>
              Tes réponses ont bien été enregistrées. Elles nous aideront directement à rendre RoadmapAI plus clair et plus utile.
            </p>
            <button type="button" className={styles.primaryPillButton} onClick={handleClose}>
              Fermer
            </button>
          </div>
        ) : (
          <form className={styles.surveyCard} onSubmit={handleNextOrSubmit} noValidate>
            <div className={styles.surveyHeader}>
              <strong>Questionnaire de découverte</strong>
              <span>3–4 min</span>
            </div>

            <div
              className={styles.progressSegments}
              role="progressbar"
              aria-label="Progression du questionnaire"
              aria-valuemin={1}
              aria-valuemax={FEEDBACK_QUESTIONS.length}
              aria-valuenow={currentIndex + 1}
            >
              {FEEDBACK_SECTIONS.map((section, index) => (
                <div key={section.id} className={styles.progressTrack} title={section.title}>
                  <span
                    className={styles.progressFill}
                    style={{ width: `${sectionProgress[index]}%` }}
                  />
                </div>
              ))}
            </div>

            <div className={styles.sectionMeta}>
              <span>
                {currentSection.title} · Question {currentIndex + 1}/{FEEDBACK_QUESTIONS.length}
              </span>
              {currentQuestion.optional ? <span className={styles.optionalTag}>Facultatif</span> : null}
            </div>

            <div className={styles.questionBody} key={currentQuestion.number}>
              <h3 className={styles.questionPrompt} id={`${dialogId}-question`}>
                {currentQuestion.prompt}
              </h3>

              {currentQuestion.kind === "choice" ? (
                <div
                  className={styles.choiceList}
                  role="radiogroup"
                  aria-labelledby={`${dialogId}-question`}
                >
                  {currentQuestion.options.map((option) => {
                    const selected = draft[currentQuestion.field] === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`${styles.choiceItem} ${selected ? styles.choiceSelected : ""}`}
                        onClick={() => updateChoice(option.value)}
                      >
                        <span className={styles.radioIndicator} aria-hidden="true">
                          <span className={styles.radioDot} />
                        </span>
                        <span className={styles.choiceLabel}>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {currentQuestion.kind === "rating" ? (
                <div className={styles.ratingGroup} role="radiogroup" aria-labelledby={`${dialogId}-question`}>
                  <div className={styles.ratingScale}>
                    {RATING_VALUES.map((score) => {
                      const selected = draft[currentQuestion.field] === score;
                      return (
                        <button
                          key={score}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`Note ${score} sur 5`}
                          className={`${styles.ratingButton} ${selected ? styles.ratingSelected : ""}`}
                          onClick={() => updateRating(score)}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>
                  <div className={styles.ratingLegend}>
                    <span>1 = {currentQuestion.minLabel}</span>
                    <span>5 = {currentQuestion.maxLabel}</span>
                  </div>
                  {currentQuestion.allowNotUsed ? (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={draft.progress_clarity === null}
                      className={`${styles.choiceItem} ${draft.progress_clarity === null ? styles.choiceSelected : ""}`}
                      onClick={() => updateRating(null)}
                    >
                      <span className={styles.radioIndicator} aria-hidden="true">
                        <span className={styles.radioDot} />
                      </span>
                      <span className={styles.choiceLabel}>
                        {currentQuestion.notUsedLabel ?? "Pas encore utilisé"}
                      </span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              {currentQuestion.kind === "text" ? (
                <div className={styles.textGroup}>
                  <textarea
                    className={styles.textarea}
                    rows={4}
                    maxLength={FEEDBACK_TEXT_MAX_LENGTH}
                    aria-labelledby={`${dialogId}-question`}
                    placeholder={currentQuestion.placeholder}
                    value={String(draft[currentQuestion.field] ?? "")}
                    onChange={(event) => updateText(event.target.value)}
                    autoFocus
                  />
                  <div className={styles.textFooter}>
                    <span>{currentQuestion.optional ? "Réponse facultative" : "Réponse requise"}</span>
                    <span>
                      {String(draft[currentQuestion.field] ?? "").trim().length} / {FEEDBACK_TEXT_MAX_LENGTH}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>

            {validationError ? (
              <p className={styles.errorAlert} role="alert">
                {validationError}
              </p>
            ) : null}

            <div className={styles.actions}>
              <button
                type="submit"
                className={styles.primaryPillButton}
                disabled={submitMutation.isPending || !canContinue}
              >
                {submitMutation.isPending ? (
                  <span className={styles.spinner} aria-hidden="true" />
                ) : isLastQuestion ? (
                  "Envoyer mon avis"
                ) : (
                  "Continuer"
                )}
              </button>

              {currentIndex > 0 ? (
                <button
                  type="button"
                  className={styles.backStepButton}
                  disabled={submitMutation.isPending}
                  onClick={handlePrevious}
                >
                  <Icon name="arrow_back" />
                  Question précédente
                </button>
              ) : null}
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
