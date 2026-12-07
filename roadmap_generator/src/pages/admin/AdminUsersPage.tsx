import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { AdminLayout } from "../../app/layouts/AdminLayout";
import { listAdminPlans, listAdminUsers, type AdminUser } from "../../features/admin/api/adminApi";
import { ActivityLoader } from "../../shared/components/ActivityLoader/ActivityLoader";
import { Icon } from "../../shared/components/Icon";
import styles from "./AdminUsersPage.module.scss";

const PAGE_SIZE = 10;
type StatusFilter = "all" | "active" | "inactive";

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));
}

function quotaLimit(user: AdminUser, plans: Awaited<ReturnType<typeof listAdminPlans>>["items"] | undefined, field: "generations_limit" | "adjustments_limit") {
  const plan = plans?.find((item) => item.id === user.plan_id) ?? (user.plan_id === null ? plans?.find((item) => item.is_default) : undefined);
  const limit = plan?.[field];
  if (limit === undefined) return "—";
  if (limit === null) return "Illimité";
  const bonus = field === "generations_limit" ? user.bonus_generations : user.bonus_adjustments;
  return (limit + bonus).toLocaleString("fr-FR");
}

function initials(user: AdminUser) {
  return (user.first_name?.[0] ?? user.name?.[0] ?? user.email[0]).toLocaleUpperCase("fr");
}

function displayName(user: AdminUser) {
  return [user.first_name, user.name].filter(Boolean).join(" ") || user.email;
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export function AdminUsersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [offset, setOffset] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string>();
  const active = status === "all" ? undefined : status === "active";

  useEffect(() => {
    const timeout = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => setOffset(0), [search, status]);

  const usersQuery = useQuery({
    queryKey: ["admin", "users", { limit: PAGE_SIZE, offset, search, active }],
    queryFn: () => listAdminUsers({ limit: PAGE_SIZE, offset, ...(search ? { search } : {}), ...(active === undefined ? {} : { active }) }),
    placeholderData: (previous) => previous,
  });
  const plansQuery = useQuery({ queryKey: ["admin", "plans"], queryFn: listAdminPlans });
  const users = usersQuery.data?.items ?? [];
  const total = usersQuery.data?.total ?? 0;
  const firstResult = total === 0 ? 0 : offset + 1;
  const lastResult = Math.min(offset + users.length, total);

  const setQuery = (value: string) => {
    setSearchInput(value);
    setOffset(0);
  };

  const exportUsers = async () => {
    setExporting(true);
    setExportError(undefined);
    try {
      const rows: AdminUser[] = [];
      let nextOffset = 0;
      let expectedTotal = Number.POSITIVE_INFINITY;
      while (nextOffset < expectedTotal) {
        const page = await listAdminUsers({ limit: 100, offset: nextOffset, ...(search ? { search } : {}), ...(active === undefined ? {} : { active }) });
        rows.push(...page.items);
        expectedTotal = page.total;
        nextOffset += page.items.length;
        if (page.items.length === 0) break;
      }
      const headers = ["Utilisateur", "E-mail", "Inscrit le", "Générations consommées", "Adaptations consommées", "Régénérations", "Recherches", "Dernière activité", "Statut"];
      const lines = rows.map((user) => [displayName(user), user.email, dateLabel(user.created_at), "", "", "", "", "", user.is_active ? "Actif" : "Inactif"].map(csvCell).join(";"));
      const blob = new Blob(["\uFEFF", [headers.map(csvCell).join(";"), ...lines].join("\r\n")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "utilisateurs-roadmapai.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("L’export n’a pas pu être généré.");
    } finally {
      setExporting(false);
    }
  };

  const rangeLabel = useMemo(() => `${firstResult} – ${lastResult} sur ${total}`, [firstResult, lastResult, total]);

  return <AdminLayout activeSection="users" onSearch={setQuery}>
    <div className={styles.page}>
      <div className={styles.headingRow}>
        <div><h1>Utilisateurs</h1><p>{total.toLocaleString("fr-FR")} comptes inscrits.</p></div>
        <button type="button" className={styles.exportButton} onClick={() => void exportUsers()} disabled={exporting || usersQuery.isLoading}>
          <Icon name="download" />{exporting ? "Export…" : "Exporter"}
        </button>
      </div>

      <div className={styles.filters}>
        <label className={styles.search}>
          <Icon name="search" />
          <span className={styles.srOnly}>Rechercher par nom ou e-mail</span>
          <input value={searchInput} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher par nom ou e-mail…" />
        </label>
        <select className={styles.select} aria-label="Trier les utilisateurs" defaultValue="recent">
          <option value="recent">Plus récents</option>
          <option value="active" disabled>Plus actifs</option>
          <option value="last-active" disabled>Dernière activité</option>
        </select>
        <select className={styles.select} aria-label="Filtrer par statut" value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
          <option value="all">Tous les statuts</option>
          <option value="active">Actif</option>
          <option value="inactive">Inactif</option>
          <option value="suspended" disabled>Suspendu</option>
        </select>
      </div>

      {exportError ? <p className={styles.exportError} role="alert">{exportError}</p> : null}

      <section className={styles.tableCard} aria-label="Liste des utilisateurs">
        <div className={styles.tableScroll}>
          <table>
            <thead><tr><th>Utilisateur</th><th>Inscrit le</th><th>Générations</th><th>Adaptations</th><th>Régénérations</th><th>Recherches</th><th>Dernière activité</th><th>Statut</th><th aria-label="Détails" /></tr></thead>
            <tbody>
              {usersQuery.isLoading ? <tr><td colSpan={9} className={styles.stateCell}><ActivityLoader title="Récupération en cours" /></td></tr> : null}
              {usersQuery.isError ? <tr><td colSpan={9} className={styles.stateCell} role="alert">Impossible de récupérer les utilisateurs. Réessayez.</td></tr> : null}
              {!usersQuery.isLoading && !usersQuery.isError && users.length === 0 ? <tr><td colSpan={9} className={styles.stateCell}>Aucun utilisateur ne correspond à votre recherche.</td></tr> : null}
              {!usersQuery.isLoading && !usersQuery.isError ? users.map((user) => {
                const generationLimit = quotaLimit(user, plansQuery.data?.items, "generations_limit");
                const adjustmentLimit = quotaLimit(user, plansQuery.data?.items, "adjustments_limit");
                return <tr key={user.id}>
                  <td><Link to={`/admin/users/${user.id}`} className={styles.userCell}><span className={styles.avatar}>{initials(user)}</span><span><strong>{displayName(user)}</strong><small>{user.email}</small></span></Link></td>
                  <td className={styles.numeric}>{dateLabel(user.created_at)}</td>
                  <td><div className={styles.quotaCell}><span>— / {generationLimit}</span><span className={styles.quotaBar} /></div></td>
                  <td className={styles.numeric}>— / {adjustmentLimit}</td>
                  <td className={styles.numeric}>—</td>
                  <td className={styles.numeric}>—</td>
                  <td>—</td>
                  <td><span className={`${styles.status} ${user.is_active ? styles.activeStatus : styles.inactiveStatus}`}>{user.is_active ? "Actif" : "Inactif"}</span></td>
                  <td className={styles.chevron}><Icon name="chevron_right" /></td>
                </tr>;
              }) : null}
            </tbody>
          </table>
        </div>
        <div className={styles.pagination}><span>{rangeLabel}</span><div>
          <button type="button" className={styles.pageButton} disabled={offset <= 0 || usersQuery.isFetching} onClick={() => setOffset((value) => Math.max(0, value - PAGE_SIZE))}>Précédent</button>
          <button type="button" className={styles.pageButton} disabled={offset + PAGE_SIZE >= total || usersQuery.isFetching} onClick={() => setOffset((value) => value + PAGE_SIZE)}>Suivant</button>
        </div></div>
      </section>
    </div>
  </AdminLayout>;
}
