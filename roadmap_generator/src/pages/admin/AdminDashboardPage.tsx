import { useQuery } from "@tanstack/react-query";
import { AdminLayout } from "../../app/layouts/AdminLayout";
import { Icon } from "../../shared/components/Icon";
import { listAdminUsers } from "../../features/admin/api/adminApi";
import styles from "./AdminDashboardPage.module.scss";

const unavailable = "Donnée non disponible via l’API.";

export function AdminDashboardPage() {
  const users = useQuery({
    queryKey: ["admin", "users", "total"],
    queryFn: () => listAdminUsers({ limit: 1, offset: 0 }),
  });
  const metrics = [
    { title: "Utilisateurs inscrits", value: users.isLoading ? "—" : users.isError ? "—" : users.data?.total.toLocaleString("fr-FR") ?? "—", caption: users.isError ? "Nombre indisponible" : "Comptes sur la plateforme", icon: "group", tone: "blue" },
    { title: "Quota fournisseur IA", value: "—", caption: unavailable, icon: "memory", tone: "gold" },
    { title: "Recherches lancées", value: "—", caption: unavailable, icon: "search", tone: "blue" },
    { title: "Erreurs de génération", value: "—", caption: unavailable, icon: "warning", tone: "gold" },
  ];

  return (
    <AdminLayout>
      <div className={styles.main}>
        <div className={styles.headingRow} id="overview">
          <div><h1>Tableau de bord</h1><p>Vue d’ensemble de la plateforme.</p></div>
          <select className={styles.period} aria-label="Période" defaultValue="30">
            <option value="30">30 derniers jours</option><option value="7">7 derniers jours</option><option value="90">90 derniers jours</option>
          </select>
        </div>

        <section className={styles.metrics} aria-label="Indicateurs de la plateforme">
          {metrics.map((metric) => <article className={`${styles.card} ${styles.metric}`} key={metric.title}>
            <div className={styles.metricTop}><span>{metric.title}</span><span className={`${styles.iconBox} ${styles[metric.tone]}`}><Icon name={metric.icon} /></span></div>
            <strong className={styles.metricValue}>{metric.value}</strong><small>{metric.caption}</small>
          </article>)}
        </section>

        <section className={styles.two} aria-label="Activité et quotas">
          <article className={styles.card}>
            <div className={styles.sectionHead}><div><h2>Activité</h2><p>Générations, adaptations et recherches par jour.</p></div><div className={styles.activityTotals}><span><b>—</b><small>générations</small></span><span><b>—</b><small>adaptations</small></span></div></div>
            <div className={styles.chart} role="img" aria-label="Aucune donnée d’activité disponible">
              <svg viewBox="0 0 700 220" preserveAspectRatio="none" aria-hidden="true"><line x1="40" x2="680" y1="196" y2="196"/><line x1="40" x2="680" y1="151" y2="151"/><line x1="40" x2="680" y1="106" y2="106"/><line x1="40" x2="680" y1="61" y2="61"/><line x1="40" x2="680" y1="16" y2="16"/></svg>
              <span>{unavailable}</span>
            </div>
            <div className={styles.legend}><span><i className={styles.blueDot} />Générations</span><span><i className={styles.greenDot} />Adaptations</span><span><i className={styles.goldDot} />Recherches</span></div>
          </article>

          <article className={styles.card}>
            <div className={styles.sectionHead}><h2>Quotas des fournisseurs</h2><span className={styles.textLink}>Gérer</span></div>
            <div className={styles.emptyPanel}><Icon name="memory" /><p>{unavailable}</p></div>
          </article>
        </section>

        <section className={styles.two} aria-label="Erreurs de génération">
          <article className={`${styles.card} ${styles.tableCard}`}>
            <div className={styles.sectionHead}><div><h2>Erreurs de génération récentes</h2><p>Les 5 dernières erreurs rencontrées.</p></div><span className={styles.textLink}>Tout voir</span></div>
            <div className={styles.tableWrap}><table><thead><tr><th>Quand</th><th>Utilisateur</th><th>Fournisseur</th><th>Type d’erreur</th><th /></tr></thead><tbody><tr><td colSpan={5} className={styles.emptyCell}>{unavailable}</td></tr></tbody></table></div>
          </article>
          <article className={styles.card}>
            <h2>Types d’erreurs</h2><p className={styles.helper}>{unavailable}</p>
            <div className={styles.errorEmpty}><Icon name="warning" /><span>Aucune donnée à afficher.</span></div>
          </article>
        </section>
      </div>
    </AdminLayout>
  );
}
