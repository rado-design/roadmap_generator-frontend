import { useState, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { createPortal } from "react-dom";
import { apiClient } from "../../shared/lib/axios";
import { queryClient } from "../../shared/lib/queryClient";
import { useAuthStore } from "../../shared/lib/authStore";
import { AppTopBar } from "../../shared/components/AppTopBar";
import { FeedbackIcon, Icon } from "../../shared/components/Icon";
import { LogoutConfirmDialog } from "../../shared/components/LogoutConfirmDialog/LogoutConfirmDialog";
import styles from "./AdminLayout.module.scss";

const links = [
  { label: "Tableau de bord", mobileLabel: "Accueil", icon: "dashboard", href: "/admin", section: "dashboard", end: true },
  { label: "Utilisateurs", mobileLabel: "Utilisateurs", icon: "group", href: "/admin/users", section: "users", end: false },
  { label: "Avis utilisateurs", mobileLabel: "Avis", icon: "thumbs_up_down", href: "/admin/feedback", section: "feedback", end: false },
  { label: "Paramètres", mobileLabel: "Paramètres", icon: "settings", href: "/admin/settings", section: "settings", end: false },
  { label: "Compte admin", mobileLabel: "Compte", icon: "verified_user", href: "/admin/account", section: "account", end: false },
];

export function AdminLayout({ children, activeSection = "dashboard", onSearch }: { children: ReactNode; activeSection?: string; onSearch?: (query: string) => void }) {
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState<string>();
  const clearAccessToken = useAuthStore((state) => state.clearAccessToken);
  const navigate = useNavigate();

  const logout = async () => {
    setLogoutBusy(true);
    try {
      await apiClient.post("api/v1/auth/logout");
      queryClient.clear();
      clearAccessToken();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Déconnexion impossible. Vérifiez votre connexion puis réessayez.");
      setLogoutOpen(false);
    } finally {
      setLogoutBusy(false);
    }
  };

  return (
    <div className={styles.layout}>
      <AppTopBar
        variant="admin"
        brandTo="/admin"
        brandSuffix={<span className={styles.adminTag}>Admin</span>}
        searchLabel="Rechercher un utilisateur"
        searchPlaceholder="Rechercher un utilisateur…"
        onSearch={onSearch}
        onLogout={() => setLogoutOpen(true)}
        isLoggingOut={logoutBusy}
        logoutError={logoutError}
      />
      <div className={styles.shell}>
        <aside className={styles.sidebar} aria-label="Navigation administration">
          <div className={styles.brand}><span className={styles.brandIcon}><Icon name="verified_user" /></span><span><strong>Espace admin</strong><small>RoadmapAI</small></span></div>
          <nav>{links.map(({ label, icon, href, section }) => <Link key={label} to={href} className={`${styles.navLink} ${activeSection === section ? styles.active : ""}`}>{section === "feedback" ? <FeedbackIcon className={styles.customNavIcon} /> : <Icon name={icon} />}<span>{label}</span></Link>)}</nav>
          <div className={styles.sidebarBottom}><button type="button" className={styles.logoutLink} onClick={() => setLogoutOpen(true)}><Icon name="logout" />Déconnexion</button></div>
        </aside>
        <div className={styles.workspace}>
          <main className={styles.main}>{children}</main>
          <footer className={styles.footer}>
            <span>© {new Date().getFullYear()} RoadmapAI. Espace réservé à l’administration.</span>
            <a href="#" onClick={(event) => event.preventDefault()}>Support &amp; Aide</a>
          </footer>
        </div>
      </div>
      <LogoutConfirmDialog open={logoutOpen} isLoading={logoutBusy} onConfirm={() => void logout()} onCancel={() => setLogoutOpen(false)} />
      {createPortal(
        <nav className={styles.mobileNavigation} aria-label="Navigation administration">
          {links.map(({ mobileLabel, icon, href, section, end }) => <NavLink key={href} to={href} end={end} aria-label={mobileLabel} className={({ isActive }) => `${styles.mobileNavLink} ${isActive ? styles.mobileActive : ""}`.trim()}>{section === "feedback" ? <FeedbackIcon className={styles.customNavIcon} /> : <Icon name={icon} />}<span>{mobileLabel}</span></NavLink>)}
        </nav>,
        document.body,
      )}
    </div>
  );
}
