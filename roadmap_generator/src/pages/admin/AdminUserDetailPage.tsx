import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { AdminLayout } from "../../app/layouts/AdminLayout";
import { getAdminUser, listAdminPlans, updateAdminUserQuota, updateAdminUserStatus } from "../../features/admin/api/adminApi";
import { ActivityLoader } from "../../shared/components/ActivityLoader/ActivityLoader";
import { Icon } from "../../shared/components/Icon";
import styles from "./AdminUserDetailPage.module.scss";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));
}

function limitLabel(value: number | null | undefined) {
  if (value === undefined) return "indisponible";
  return value === null ? "illimité" : value.toLocaleString("fr-FR");
}

function userName(user: { first_name: string | null; name: string | null; email: string }) {
  return [user.first_name, user.name].filter(Boolean).join(" ") || user.email;
}

export function AdminUserDetailPage() {
  const { userId: userIdParam } = useParams();
  const userId = Number(userIdParam);
  const queryClient = useQueryClient();
  const [useDefaults, setUseDefaults] = useState(false);
  const [generations, setGenerations] = useState("");
  const [adjustments, setAdjustments] = useState("");
  const [formError, setFormError] = useState<string>();
  const [feedback, setFeedback] = useState<string>();

  const userQuery = useQuery({ queryKey: ["admin", "users", "detail", userId], queryFn: () => getAdminUser(userId), enabled: Number.isInteger(userId) && userId > 0 });
  const plansQuery = useQuery({ queryKey: ["admin", "plans"], queryFn: listAdminPlans });
  const user = userQuery.data;
  const defaultPlan = plansQuery.data?.items.find((plan) => plan.is_default);
  const defaultGenerationLimit = defaultPlan?.generations_limit ?? (defaultPlan && defaultPlan.generations_limit === null ? null : undefined);
  const defaultAdjustmentLimit = defaultPlan?.adjustments_limit ?? (defaultPlan && defaultPlan.adjustments_limit === null ? null : undefined);

  useEffect(() => {
    if (!user) return;
    setGenerations(user.generations_limit?.toString() ?? "");
    setAdjustments(user.adjustments_limit?.toString() ?? "");
    setUseDefaults(user.plan_id === null && user.bonus_generations === 0 && user.bonus_adjustments === 0);
  }, [user]);

  const quotaMutation = useMutation({
    mutationFn: (payload: { plan_id: number | null; bonus_generations: number; bonus_adjustments: number }) => updateAdminUserQuota(userId, payload),
    onSuccess: async () => {
      setFeedback("Quotas enregistrés.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "users", "detail", userId] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
      ]);
    },
    onError: () => setFormError("Impossible d’enregistrer les quotas. Vérifiez les valeurs puis réessayez."),
  });
  const statusMutation = useMutation({
    mutationFn: (isActive: boolean) => updateAdminUserStatus(userId, isActive),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "users", "detail", userId] }),
        queryClient.invalidateQueries({ queryKey: ["admin", "users"] }),
      ]);
    },
  });

  const displayName = user ? userName(user) : "Utilisateur";
  const quotaOptions = useMemo(() => plansQuery.data?.items.filter((plan) =>
    plan.generations_limit !== null && plan.adjustments_limit !== null,
  ) ?? [], [plansQuery.data]);

  const resetForm = () => {
    if (!user) return;
    setGenerations(user.generations_limit?.toString() ?? "");
    setAdjustments(user.adjustments_limit?.toString() ?? "");
    setUseDefaults(user.plan_id === null && user.bonus_generations === 0 && user.bonus_adjustments === 0);
    setFormError(undefined);
    setFeedback(undefined);
  };

  const saveQuotas = () => {
    if (!user) return;
    setFormError(undefined);
    setFeedback(undefined);
    if (useDefaults) {
      quotaMutation.mutate({ plan_id: null, bonus_generations: 0, bonus_adjustments: 0 });
      return;
    }

    const generationTarget = Number(generations);
    const adjustmentTarget = Number(adjustments);
    if (!generations || !adjustments || !Number.isInteger(generationTarget) || !Number.isInteger(adjustmentTarget) || generationTarget < 0 || adjustmentTarget < 0) {
      setFormError("Saisissez un nombre entier positif pour chaque quota.");
      return;
    }

    const candidates = quotaOptions.filter((plan) => plan.generations_limit! <= generationTarget && plan.adjustments_limit! <= adjustmentTarget)
      .sort((a, b) => (b.generations_limit! + b.adjustments_limit!) - (a.generations_limit! + a.adjustments_limit!));
    const basePlan = candidates[0];
    if (!basePlan) {
      setFormError("Aucun plan disponible ne permet ces limites. Les quotas personnalisés peuvent augmenter les limites d’un plan.");
      return;
    }
    quotaMutation.mutate({
      plan_id: basePlan.is_default ? null : basePlan.id,
      bonus_generations: generationTarget - basePlan.generations_limit!,
      bonus_adjustments: adjustmentTarget - basePlan.adjustments_limit!,
    });
  };

  const toggleDefaults = (checked: boolean) => {
    setUseDefaults(checked);
    setFormError(undefined);
    setFeedback(undefined);
    if (checked) {
      setGenerations(defaultGenerationLimit?.toString() ?? "");
      setAdjustments(defaultAdjustmentLimit?.toString() ?? "");
    }
  };

  if (!Number.isInteger(userId) || userId < 1) return <AdminLayout activeSection="users"><p className={styles.error}>Identifiant utilisateur invalide.</p></AdminLayout>;

  return <AdminLayout activeSection="users">
    <div className={styles.page}>
      {userQuery.isLoading ? <div className={styles.loading}><ActivityLoader title="Récupération en cours" /></div> : null}
      {userQuery.isError ? <div className={styles.error} role="alert"><p>Impossible de récupérer cet utilisateur.</p><button type="button" onClick={() => void userQuery.refetch()}>Réessayer</button></div> : null}

      {user ? <>
        <nav className={styles.breadcrumb} aria-label="Fil d’Ariane"><Link to="/admin/users">Utilisateurs</Link><span>›</span><span>{displayName}</span></nav>
        <section className={styles.identityCard}>
          <div className={styles.identity}>
            <span className={styles.avatar}>{(user.first_name?.[0] ?? user.name?.[0] ?? user.email[0]).toLocaleUpperCase("fr")}</span>
            <div className={styles.identityText}>
              <div className={styles.titleLine}><h1>{displayName}</h1><span className={`${styles.status} ${user.is_active ? styles.activeStatus : styles.inactiveStatus}`}>{user.is_active ? "Actif" : "Inactif"}</span></div>
              <p>{user.email} · Inscrit le {dateLabel(user.created_at)} · Dernière activité —</p>
            </div>
          </div>
          <div className={styles.actions}>
            <button className={styles.outlineButton} type="button" disabled title="Le backend ne propose pas de remise à zéro des compteurs."><Icon name="restart_alt" />Réinitialiser les compteurs</button>
            <button className={styles.suspendButton} type="button" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate(!user.is_active)}>
              <Icon name={user.is_active ? "pause" : "play_arrow"} />{user.is_active ? "Suspendre le compte" : "Réactiver le compte"}
            </button>
          </div>
        </section>

        <h2 className={styles.sectionTitle}>Activité</h2>
        <section className={styles.activityGrid} aria-label="Activité du compte">
          <article className={`${styles.card} ${styles.activityCard}`}><div className={styles.metricLabel}>Générations</div><strong>{user.generations_used.toLocaleString("fr-FR")}</strong><small>{user.generations_limit !== null && user.generations_used >= user.generations_limit ? `Limite atteinte (${user.generations_used} / ${user.generations_limit})` : `${user.generations_used} / ${limitLabel(user.generations_limit)} sur la période`}</small></article>
          <article className={`${styles.card} ${styles.activityCard}`}><div className={styles.metricLabel}>Régénérations</div><strong>—</strong><small>Donnée non disponible</small></article>
          <article className={`${styles.card} ${styles.activityCard}`}><div className={styles.metricLabel}>Recherches lancées</div><strong>—</strong><small>Donnée non disponible</small></article>
          <article className={`${styles.card} ${styles.activityCard}`}><div className={styles.metricLabel}>Adaptations</div><strong>{user.adjustments_used.toLocaleString("fr-FR")}</strong><small>{user.adjustments_limit !== null && user.adjustments_used >= user.adjustments_limit ? `Limite atteinte (${user.adjustments_used} / ${user.adjustments_limit})` : `${user.adjustments_used} / ${limitLabel(user.adjustments_limit)} autorisées`}</small></article>
        </section>

        <h2 className={styles.sectionTitle}>Quotas de cet utilisateur</h2>
        <section className={`${styles.card} ${styles.quotaCard}`}>
          <div className={styles.settingRow}><div><strong>Générations autorisées</strong><span>Nombre de roadmaps que cet utilisateur peut générer. Quota par défaut : {limitLabel(defaultGenerationLimit)}.</span></div><div className={styles.numberControl} role="group" aria-label="Générations autorisées"><button type="button" aria-label="Diminuer les générations" disabled={useDefaults} onClick={() => setGenerations((value) => String(Math.max(0, Number(value || 0) - 1)))}>−</button><input type="number" min="0" step="1" value={generations} disabled={useDefaults} aria-label="Générations autorisées" onChange={(event) => setGenerations(event.target.value)} /><button type="button" aria-label="Augmenter les générations" disabled={useDefaults} onClick={() => setGenerations((value) => String(Number(value || 0) + 1))}>+</button></div></div>
          <div className={styles.settingRow}><div><strong>Adaptations autorisées</strong><span>Nombre d’adaptations de la suite. Quota par défaut : {limitLabel(defaultAdjustmentLimit)}.</span></div><div className={styles.numberControl} role="group" aria-label="Adaptations autorisées"><button type="button" aria-label="Diminuer les adaptations" disabled={useDefaults} onClick={() => setAdjustments((value) => String(Math.max(0, Number(value || 0) - 1)))}>−</button><input type="number" min="0" step="1" value={adjustments} disabled={useDefaults} aria-label="Adaptations autorisées" onChange={(event) => setAdjustments(event.target.value)} /><button type="button" aria-label="Augmenter les adaptations" disabled={useDefaults} onClick={() => setAdjustments((value) => String(Number(value || 0) + 1))}>+</button></div></div>
          <div className={styles.settingRow}><div><strong>Utiliser les quotas par défaut</strong><span>Désactivé : les valeurs ci-dessus remplacent celles des paramètres.</span></div><label className={styles.switch}><input type="checkbox" checked={useDefaults} aria-label="Utiliser les quotas par défaut" onChange={(event) => toggleDefaults(event.target.checked)} /><i /></label></div>
          {plansQuery.isError ? <p className={styles.formError} role="alert">Impossible de récupérer les plans de quota.</p> : null}
          {formError ? <p className={styles.formError} role="alert">{formError}</p> : null}
          {feedback ? <p className={styles.feedback} role="status">{feedback}</p> : null}
          {quotaMutation.isError ? <p className={styles.formError} role="alert">Enregistrement des quotas impossible.</p> : null}
          {statusMutation.isError ? <p className={styles.formError} role="alert">Modification du statut impossible.</p> : null}
          <div className={styles.quotaActions}><button className={styles.outlineButton} type="button" onClick={resetForm}>Annuler</button><button className={styles.primaryButton} type="button" disabled={quotaMutation.isPending || plansQuery.isLoading} onClick={saveQuotas}>{quotaMutation.isPending ? "Enregistrement…" : "Enregistrer les quotas"}</button></div>
        </section>
      </> : null}
    </div>
  </AdminLayout>;
}
