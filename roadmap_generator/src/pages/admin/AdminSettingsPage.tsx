import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminLayout } from "../../app/layouts/AdminLayout";
import { listAdminPlans, updateAdminPlan } from "../../features/admin/api/adminApi";
import { Icon } from "../../shared/components/Icon";
import styles from "./AdminSettingsPage.module.scss";

function NumberControl({ value, onChange, label, disabled = false }: { value: string; onChange: (value: string) => void; label: string; disabled?: boolean }) {
  const parsed = value === "" ? 0 : Number(value);
  const setValue = (next: number) => onChange(String(Math.max(0, Math.min(100_000, next))));
  return <div className={styles.numberControl}>
    <button type="button" aria-label={`Diminuer ${label}`} disabled={disabled || parsed <= 0} onClick={() => setValue(parsed - 1)}>−</button>
    <input aria-label={label} type="number" min="0" max="100000" value={value} placeholder="∞" disabled={disabled} onChange={(event) => onChange(event.target.value)} />
    <button type="button" aria-label={`Augmenter ${label}`} disabled={disabled || parsed >= 100_000} onClick={() => setValue(parsed + 1)}>+</button>
  </div>;
}

function DisabledSwitch({ checked, label }: { checked?: boolean; label: string }) {
  return <label className={styles.switch} aria-label={label} title="Ce réglage n’est pas disponible dans l’API">
    <input type="checkbox" checked={checked ?? false} disabled readOnly />
    <i />
  </label>;
}

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const plansQuery = useQuery({ queryKey: ["admin", "plans"], queryFn: listAdminPlans });
  const defaultPlan = plansQuery.data?.items.find((plan) => plan.is_default);
  const [generations, setGenerations] = useState("");
  const [adjustments, setAdjustments] = useState("");
  const [feedback, setFeedback] = useState<string>();
  const [formError, setFormError] = useState<string>();

  useEffect(() => {
    if (!defaultPlan) return;
    setGenerations(defaultPlan.generations_limit?.toString() ?? "");
    setAdjustments(defaultPlan.adjustments_limit?.toString() ?? "");
  }, [defaultPlan?.id, defaultPlan?.generations_limit, defaultPlan?.adjustments_limit]);

  const saveMutation = useMutation({
    mutationFn: (payload: { generations_limit: number | null; adjustments_limit: number | null }) => updateAdminPlan(defaultPlan!.id, payload),
    onSuccess: async () => {
      setFeedback("Quotas par défaut enregistrés.");
      await queryClient.invalidateQueries({ queryKey: ["admin", "plans"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: () => setFormError("Impossible d’enregistrer les quotas. Vérifiez les valeurs puis réessayez."),
  });

  const save = () => {
    setFormError(undefined);
    setFeedback(undefined);
    const parseLimit = (value: string) => {
      if (value.trim() === "") return null;
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 100_000) throw new Error();
      return parsed;
    };
    try {
      if (!defaultPlan) return;
      saveMutation.mutate({ generations_limit: parseLimit(generations), adjustments_limit: parseLimit(adjustments) });
    } catch {
      setFormError("Saisissez un nombre entier entre 0 et 100 000, ou laissez le champ vide pour une limite illimitée.");
    }
  };

  const reset = () => {
    setGenerations(defaultPlan?.generations_limit?.toString() ?? "");
    setAdjustments(defaultPlan?.adjustments_limit?.toString() ?? "");
    setFeedback(undefined);
    setFormError(undefined);
  };

  const planError = plansQuery.isError ? "Impossible de récupérer les quotas. Réessayez." : !plansQuery.isLoading && !defaultPlan ? "Aucun plan par défaut n’est configuré." : undefined;

  return <AdminLayout activeSection="settings">
    <div className={styles.page}>
      <div className={styles.headingRow}><div><h1>Paramètres</h1><p>Quotas, fournisseurs et alertes de la plateforme.</p></div></div>

      <div className={styles.sections}>
        <section className={styles.card} aria-labelledby="default-quotas-title">
          <h2 id="default-quotas-title">Quotas par défaut</h2>
          <p className={styles.helpIntro}>S’appliquent aux nouveaux utilisateurs. Vous pouvez les modifier pour chaque utilisateur depuis sa fiche.</p>
          {planError ? <p className={styles.error} role="alert">{planError}</p> : null}
          <div className={styles.settingRow}>
            <div><strong>Générations par utilisateur</strong><span>Nombre de roadmaps qu’un utilisateur peut générer.</span></div>
            <NumberControl label="Générations par utilisateur" value={generations} onChange={setGenerations} disabled={!defaultPlan || plansQuery.isLoading || saveMutation.isPending} />
          </div>
          <div className={styles.settingRow}>
            <div><strong>Adaptations par utilisateur</strong><span>Nombre d’adaptations de la suite autorisées.</span></div>
            <NumberControl label="Adaptations par utilisateur" value={adjustments} onChange={setAdjustments} disabled={!defaultPlan || plansQuery.isLoading || saveMutation.isPending} />
          </div>
          <div className={styles.settingRow}>
            <div><strong>Régénérations de ressources illimitées</strong><span>Désactivez pour fixer une limite par utilisateur.</span><small>La limite de modification exposée par l’API partage le quota d’adaptations ; aucun quota distinct pour les ressources n’est disponible.</small></div>
            <DisabledSwitch label="Régénérations de ressources illimitées" />
          </div>
          <div className={styles.settingRow}>
            <div><strong>Appliquer aux utilisateurs existants</strong><span>Remplace le quota des comptes qui utilisent la valeur par défaut. Les quotas personnalisés ne sont pas modifiés.</span><small>La modification du plan par défaut s’applique déjà aux comptes qui l’utilisent. Le comportement séparé de remplacement n’est pas exposé par l’API.</small></div>
            <DisabledSwitch label="Appliquer aux utilisateurs existants" />
          </div>
          {feedback ? <p className={styles.success} role="status">{feedback}</p> : null}
          {formError ? <p className={styles.error} role="alert">{formError}</p> : null}
          <div className={styles.actions}><button type="button" className={styles.outlineButton} onClick={reset} disabled={saveMutation.isPending}>Annuler</button><button type="button" className={styles.primaryButton} onClick={save} disabled={!defaultPlan || plansQuery.isLoading || saveMutation.isPending}>{saveMutation.isPending ? "Enregistrement…" : "Enregistrer les paramètres"}</button></div>
        </section>

        <section className={styles.card} aria-labelledby="provider-title">
          <h2 id="provider-title">Fournisseur IA</h2>
          <p className={styles.helpIntro}>Choisissez le fournisseur utilisé pour générer et adapter les roadmaps.</p>
          <p className={styles.unavailable}><Icon name="info" /> Les fournisseurs sont configurés côté serveur. Leur état et leur consommation ne sont pas consultables ou modifiables depuis l’API d’administration.</p>
          <div className={styles.providerChoices}>
            {(["Grok (xAI)", "OpenRouter"] as const).map((provider) => <label className={styles.providerChoice} key={provider}>
              <input type="radio" name="ai-provider" disabled />
              <span><strong>{provider}</strong><small>Configuration non disponible via l’API</small></span>
            </label>)}
          </div>
          <div className={styles.settingRow}>
            <div><strong>Basculer vers un fournisseur de secours en cas d’échec</strong><span>Utiliser automatiquement un fournisseur de repli si le fournisseur principal échoue.</span></div>
            <DisabledSwitch label="Fournisseur de secours" />
          </div>
          <div className={styles.keyGrid}>
            <label><span>Clé API Grok</span><input className={styles.input} type="password" value="" placeholder="Non configurable depuis l’application" disabled /></label>
            <label><span>Clé API OpenRouter</span><input className={styles.input} type="password" value="" placeholder="Non configurable depuis l’application" disabled /></label>
          </div>
        </section>

        <section className={styles.card} aria-labelledby="alerts-title">
          <h2 id="alerts-title">Alertes de quota</h2>
          <p className={styles.helpIntro}>Soyez prévenu avant qu’un fournisseur n’atteigne sa limite.</p>
          <p className={styles.unavailable}><Icon name="info" /> Les seuils d’alerte et les notifications ne sont pas exposés par l’API d’administration.</p>
          <div className={styles.settingRow}>
            <div><strong>Seuil d’alerte</strong><span>Pourcentage d’utilisation à partir duquel envoyer une alerte.</span></div>
            <div className={styles.threshold}><input className={styles.input} type="number" min="1" max="100" placeholder="—" disabled aria-label="Seuil d’alerte en pourcentage" /><span>%</span></div>
          </div>
          <div className={styles.settingRow}>
            <div><strong>Notifications par e-mail</strong><span>Recevoir un e-mail lorsque ce seuil est atteint.</span></div>
            <DisabledSwitch label="Notifications par e-mail" />
          </div>
        </section>
      </div>
    </div>
  </AdminLayout>;
}
