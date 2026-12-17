import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { AdminLayout } from "../../app/layouts/AdminLayout";
import {
  getAdminFeedbackDetail,
  getAdminFeedbackStats,
  listAdminFeedback,
  type AdminFeedbackDetail,
  type AdminFeedbackItem,
} from "../../features/admin/api/adminApi";
import {
  FEEDBACK_QUESTIONS,
  FEEDBACK_SECTIONS,
  type FeedbackDevice,
  type FeedbackHelpfulness,
  type FeedbackLevel,
  type FeedbackQuestion,
} from "../../features/feedback";
import { ActivityLoader } from "../../shared/components/ActivityLoader/ActivityLoader";
import { Icon } from "../../shared/components/Icon";
import styles from "./AdminFeedbackPage.module.scss";

const PAGE_SIZE = 15;

const LEVEL_LABELS: Record<FeedbackLevel, string> = {
  beginner: "Débutant",
  intermediate: "Intermédiaire",
  advanced: "Avancé",
};

const COULD_HELP_LABELS: Record<FeedbackHelpfulness, string> = {
  certainly: "Oui, certainement",
  probably: "Probablement",
  maybe: "Peut-être",
  no: "Non, pas vraiment",
};

const COULD_HELP_ORDER: FeedbackHelpfulness[] = ["certainly", "probably", "maybe", "no"];

const DEVICE_LABELS: Record<FeedbackDevice, string> = {
  mobile: "Mobile",
  desktop: "Desktop",
  both: "Les deux",
};

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDateShort(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

function formatRatingAverage(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return `${value.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} / 5`;
}

function formatAnswerValue(question: FeedbackQuestion, detail: AdminFeedbackDetail): string {
  const raw = detail[question.field];
  if (question.kind === "choice") {
    const match = question.options.find((option) => option.value === raw);
    return match ? match.label : String(raw ?? "—");
  }
  if (question.kind === "rating") {
    if (raw === null || raw === undefined) {
      return question.allowNotUsed ? (question.notUsedLabel ?? "Pas encore utilisé") : "—";
    }
    return `${raw} / 5`;
  }
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw;
  }
  return "Non renseigné";
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

function FeedbackDetailDialog({
  feedbackId,
  onClose,
}: {
  feedbackId: number | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();

  const detailQuery = useQuery({
    queryKey: ["admin", "feedback", "detail", feedbackId],
    queryFn: () => getAdminFeedbackDetail(feedbackId!),
    enabled: feedbackId !== null,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (feedbackId !== null && !dialog.open) dialog.showModal();
    if (feedbackId === null && dialog.open) dialog.close();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [feedbackId]);

  const detail = detailQuery.data;

  return (
    <dialog
      ref={dialogRef}
      className={styles.detailDialog}
      aria-labelledby={`${dialogId}-title`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.detailDialogBody}>
        <header className={styles.detailHeader}>
          <div>
            <span className={styles.detailEyebrow}>Détail du questionnaire</span>
            <h2 id={`${dialogId}-title`}>
              {detail ? detail.user_email : feedbackId ? `Avis #${feedbackId}` : "Avis utilisateur"}
            </h2>
            {detail ? (
              <div className={styles.detailMeta}>
                <span>Soumis le {formatDateTime(detail.created_at)}</span>
                <span>·</span>
                <Link to={`/admin/users/${detail.user_id}`} onClick={onClose}>
                  Voir le compte utilisateur
                </Link>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className={styles.closeDialogButton}
            aria-label="Fermer le détail de l'avis"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </header>

        {detailQuery.isLoading ? (
          <div className={styles.detailState}>
            <ActivityLoader title="Chargement des réponses" />
          </div>
        ) : detailQuery.isError || !detail ? (
          <div className={styles.detailState} role="alert">
            <p>Impossible de charger cet avis.</p>
            <button type="button" className={styles.pageButton} onClick={() => void detailQuery.refetch()}>
              Réessayer
            </button>
          </div>
        ) : (
          <div className={styles.detailSections}>
            {FEEDBACK_SECTIONS.map((section) => {
              const sectionQuestions = FEEDBACK_QUESTIONS.filter(
                (question) => question.sectionId === section.id,
              );
              return (
                <section key={section.id} className={styles.detailSection}>
                  <h3>{section.title}</h3>
                  <dl className={styles.qaList}>
                    {sectionQuestions.map((question) => {
                      const raw = detail[question.field];
                      const isUnfilled = question.kind === "text" && (!raw || String(raw).trim().length === 0);
                      const isRating = question.kind === "rating" && typeof raw === "number";
                      return (
                        <div key={question.number} className={styles.qaItem}>
                          <dt>
                            <span className={styles.questionNumber}>Q{question.number}</span>
                            <span>{question.prompt}</span>
                          </dt>
                          <dd className={isUnfilled ? styles.mutedAnswer : undefined}>
                            {isRating ? (
                              <span className={styles.ratingAnswer}>
                                <strong>{raw} / 5</strong>
                                <span className={styles.ratingBar} aria-hidden="true">
                                  <i style={{ width: `${(Number(raw) / 5) * 100}%` }} />
                                </span>
                              </span>
                            ) : (
                              formatAnswerValue(question, detail)
                            )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}

export function AdminFeedbackPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [couldHelp, setCouldHelp] = useState<FeedbackHelpfulness | "">("");
  const [startingLevel, setStartingLevel] = useState<FeedbackLevel | "">("");
  const [device, setDevice] = useState<FeedbackDevice | "">("");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [offset, setOffset] = useState(0);
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string>();

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setOffset(0);
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  const activeFilters = useMemo(
    () => ({
      ...(search ? { search } : {}),
      ...(couldHelp ? { could_help: couldHelp } : {}),
      ...(startingLevel ? { starting_level: startingLevel } : {}),
      ...(device ? { device } : {}),
      ...(createdFrom ? { created_from: createdFrom } : {}),
      ...(createdTo ? { created_to: createdTo } : {}),
    }),
    [couldHelp, createdFrom, createdTo, device, search, startingLevel],
  );

  const hasActiveFilters = Object.keys(activeFilters).length > 0;

  const statsQuery = useQuery({
    queryKey: ["admin", "feedback", "stats"],
    queryFn: getAdminFeedbackStats,
  });

  const feedbackQuery = useQuery({
    queryKey: ["admin", "feedback", "list", { limit: PAGE_SIZE, offset, ...activeFilters }],
    queryFn: () => listAdminFeedback({ limit: PAGE_SIZE, offset, ...activeFilters }),
    placeholderData: (previous) => previous,
  });

  const items = feedbackQuery.data?.items ?? [];
  const total = feedbackQuery.data?.total ?? 0;
  const firstResult = total === 0 ? 0 : offset + 1;
  const lastResult = Math.min(offset + items.length, total);
  const rangeLabel = `${firstResult} – ${lastResult} sur ${total}`;

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCouldHelp("");
    setStartingLevel("");
    setDevice("");
    setCreatedFrom("");
    setCreatedTo("");
    setOffset(0);
  };

  const handleTopbarSearch = (value: string) => {
    setSearchInput(value);
    setSearch(value.trim());
    setOffset(0);
  };

  const exportCsv = async () => {
    setExporting(true);
    setExportError(undefined);
    try {
      const summaries: AdminFeedbackItem[] = [];
      let nextOffset = 0;
      let expectedTotal = Number.POSITIVE_INFINITY;
      while (nextOffset < expectedTotal) {
        const page = await listAdminFeedback({ limit: 100, offset: nextOffset, ...activeFilters });
        summaries.push(...page.items);
        expectedTotal = page.total;
        nextOffset += page.items.length;
        if (page.items.length === 0) break;
      }

      const details = await Promise.all(
        summaries.map((item) => getAdminFeedbackDetail(item.id)),
      );

      const headers = [
        "ID",
        "Utilisateur",
        "Date",
        ...FEEDBACK_QUESTIONS.map((question) => `Q${question.number}. ${question.prompt}`),
      ];
      const rows = details.map((detail) =>
        [
          String(detail.id),
          detail.user_email,
          formatDateTime(detail.created_at),
          ...FEEDBACK_QUESTIONS.map((question) => formatAnswerValue(question, detail)),
        ]
          .map(csvCell)
          .join(";"),
      );

      const blob = new Blob(["\uFEFF", [headers.map(csvCell).join(";"), ...rows].join("\r\n")], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "avis-roadmapai.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("L’export CSV n’a pas pu être généré.");
    } finally {
      setExporting(false);
    }
  };

  const stats = statsQuery.data;

  return (
    <AdminLayout activeSection="feedback" onSearch={handleTopbarSearch}>
      <div className={styles.page}>
        <div className={styles.headingRow}>
          <div>
            <h1>Avis utilisateurs</h1>
            <p>
              {total.toLocaleString("fr-FR")} réponse{total === 1 ? "" : "s"} au questionnaire
              {hasActiveFilters ? " (filtrées)" : ""}.
            </p>
          </div>
          <button
            type="button"
            className={styles.exportButton}
            onClick={() => void exportCsv()}
            disabled={exporting || feedbackQuery.isLoading || total === 0}
          >
            <Icon name="download" />
            {exporting ? "Export…" : "Exporter CSV"}
          </button>
        </div>

        <section className={styles.statsGrid} aria-label="Synthèse des avis">
          <article className={styles.statCard}>
            <span className={styles.statLabel}>Total d’avis reçus</span>
            <strong className={styles.statValue}>
              {statsQuery.isLoading ? "—" : (stats?.total ?? 0).toLocaleString("fr-FR")}
            </strong>
            <small>1 réponse max par compte</small>
          </article>
          <article className={styles.statCard}>
            <span className={styles.statLabel}>Prise en main (Q4 · Q5)</span>
            <strong className={styles.statValue}>
              {formatRatingAverage(stats?.averages.ease_create)}
            </strong>
            <small>Fonctionnalités : {formatRatingAverage(stats?.averages.ease_features)}</small>
          </article>
          <article className={styles.statCard}>
            <span className={styles.statLabel}>Qualité roadmap (Q10 · Q11 · Q12)</span>
            <strong className={styles.statValue}>
              {formatRatingAverage(stats?.averages.roadmap_fit)}
            </strong>
            <small>
              Étapes : {formatRatingAverage(stats?.averages.steps_realistic)} · Ressources :{" "}
              {formatRatingAverage(stats?.averages.resources_relevant)}
            </small>
          </article>
          <article className={styles.statCard}>
            <span className={styles.statLabel}>Clarté du suivi (Q15)</span>
            <strong className={styles.statValue}>
              {formatRatingAverage(stats?.averages.progress_clarity)}
            </strong>
            <small>Hors « Pas encore utilisé »</small>
          </article>
        </section>

        {stats ? (
          <section className={styles.distributionCard} aria-label="Répartition de l'utilité perçue (Q9)">
            <div className={styles.distributionHead}>
              <h2>Utilité perçue (Q9)</h2>
              <span>L’app pourrait-elle aider à atteindre l’objectif ?</span>
            </div>
            <div className={styles.distributionBars}>
              {COULD_HELP_ORDER.map((key) => {
                const count = stats.could_help[key] ?? 0;
                const percent = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={key} className={styles.distributionItem}>
                    <div className={styles.distributionMeta}>
                      <span>{COULD_HELP_LABELS[key]}</span>
                      <strong>
                        {count} ({percent}%)
                      </strong>
                    </div>
                    <div className={styles.distributionTrack}>
                      <span className={styles[`help_${key}`]} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        <div className={styles.filters}>
          <label className={styles.search}>
            <Icon name="search" />
            <span className={styles.srOnly}>Rechercher par e-mail ou objectif Q1</span>
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Rechercher par e-mail ou objectif (Q1)…"
            />
          </label>
          <select
            className={styles.select}
            aria-label="Filtrer par utilité perçue (Q9)"
            value={couldHelp}
            onChange={(event) => {
              setCouldHelp(event.target.value as FeedbackHelpfulness | "");
              setOffset(0);
            }}
          >
            <option value="">Utilité (Q9) : Toutes</option>
            {COULD_HELP_ORDER.map((value) => (
              <option key={value} value={value}>
                {COULD_HELP_LABELS[value]}
              </option>
            ))}
          </select>
          <select
            className={styles.select}
            aria-label="Filtrer par niveau (Q2)"
            value={startingLevel}
            onChange={(event) => {
              setStartingLevel(event.target.value as FeedbackLevel | "");
              setOffset(0);
            }}
          >
            <option value="">Niveau (Q2) : Tous</option>
            <option value="beginner">Débutant</option>
            <option value="intermediate">Intermédiaire</option>
            <option value="advanced">Avancé</option>
          </select>
          <select
            className={styles.select}
            aria-label="Filtrer par appareil (Q16)"
            value={device}
            onChange={(event) => {
              setDevice(event.target.value as FeedbackDevice | "");
              setOffset(0);
            }}
          >
            <option value="">Appareil (Q16) : Tous</option>
            <option value="desktop">Desktop</option>
            <option value="mobile">Mobile</option>
            <option value="both">Les deux</option>
          </select>
          <label className={styles.dateField}>
            <span>Du</span>
            <input
              type="date"
              aria-label="Date de début"
              value={createdFrom}
              onChange={(event) => {
                setCreatedFrom(event.target.value);
                setOffset(0);
              }}
            />
          </label>
          <label className={styles.dateField}>
            <span>Au</span>
            <input
              type="date"
              aria-label="Date de fin"
              value={createdTo}
              onChange={(event) => {
                setCreatedTo(event.target.value);
                setOffset(0);
              }}
            />
          </label>
          {hasActiveFilters ? (
            <button type="button" className={styles.resetButton} onClick={resetFilters}>
              Réinitialiser
            </button>
          ) : null}
        </div>

        {exportError ? <p className={styles.exportError} role="alert">{exportError}</p> : null}

        <section className={styles.tableCard} aria-label="Liste des avis utilisateurs">
          <div className={styles.tableScroll}>
            <table>
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Objectif (Q1)</th>
                  <th>Niveau (Q2)</th>
                  <th>Utilité (Q9)</th>
                  <th>Appareil (Q16)</th>
                  <th>Soumis le</th>
                  <th aria-label="Détail" />
                </tr>
              </thead>
              <tbody>
                {feedbackQuery.isLoading ? (
                  <tr>
                    <td colSpan={7} className={styles.stateCell}>
                      <ActivityLoader title="Chargement des avis" />
                    </td>
                  </tr>
                ) : feedbackQuery.isError ? (
                  <tr>
                    <td colSpan={7} className={styles.stateCell} role="alert">
                      Impossible de charger les avis utilisateurs. Réessayez.
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className={styles.stateCell}>
                      {hasActiveFilters
                        ? "Aucun avis ne correspond à ces filtres."
                        : "Aucun avis utilisateur enregistré pour le moment."}
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr
                      key={item.id}
                      className={styles.clickableRow}
                      onClick={() => setSelectedFeedbackId(item.id)}
                    >
                      <td className={styles.emailCell}>
                        <strong>{item.user_email}</strong>
                      </td>
                      <td className={styles.goalCell} title={item.goal}>
                        <span>{item.goal}</span>
                      </td>
                      <td>{LEVEL_LABELS[item.starting_level]}</td>
                      <td>
                        <span className={`${styles.badge} ${styles[`badge_${item.could_help}`]}`}>
                          {COULD_HELP_LABELS[item.could_help]}
                        </span>
                      </td>
                      <td>{DEVICE_LABELS[item.device]}</td>
                      <td className={styles.numeric}>{formatDateShort(item.created_at)}</td>
                      <td className={styles.chevron}>
                        <button
                          type="button"
                          className={styles.rowButton}
                          aria-label={`Consulter l'avis de ${item.user_email}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedFeedbackId(item.id);
                          }}
                        >
                          <Icon name="chevron_right" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className={styles.pagination}>
            <span>{rangeLabel}</span>
            <div>
              <button
                type="button"
                className={styles.pageButton}
                disabled={offset <= 0 || feedbackQuery.isFetching}
                onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}
              >
                Précédent
              </button>
              <button
                type="button"
                className={styles.pageButton}
                disabled={offset + PAGE_SIZE >= total || feedbackQuery.isFetching}
                onClick={() => setOffset((value) => value + PAGE_SIZE)}
              >
                Suivant
              </button>
            </div>
          </div>
        </section>
      </div>

      <FeedbackDetailDialog
        feedbackId={selectedFeedbackId}
        onClose={() => setSelectedFeedbackId(null)}
      />
    </AdminLayout>
  );
}
