import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { apiClient } from "../../shared/lib/axios";
import { queryClient } from "../../shared/lib/queryClient";
import { useAuthStore } from "../../shared/lib/authStore";
import { AppTopBar } from "../../shared/components/AppTopBar";
import { Icon } from "../../shared/components/Icon";
import { LogoutConfirmDialog } from "../../shared/components/LogoutConfirmDialog/LogoutConfirmDialog";
import styles from "./AdminLayout.module.scss";

const links = [
  { label: "Tableau de bord", icon: "dashboard", active: true },
  { label: "Utilisateurs", icon: "group" },
  { label: "Paramètres", icon: "settings" },
  { label: "Compte admin", icon: "verified_user" },
];

export function AdminLayout({ children }: { children: ReactNode }) {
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
        onLogout={() => setLogoutOpen(true)}
        isLoggingOut={logoutBusy}
        logoutError={logoutError}
      />
      <div className={styles.shell}>
        <aside className={styles.sidebar} aria-label="Navigation administration">
          <div className={styles.brand}><span className={styles.brandIcon}><Icon name="verified_user" /></span><span><strong>Espace admin</strong><small>RoadmapAI</small></span></div>
          <nav>{links.map(({ label, icon, active }) => <a key={label} href="#" className={`${styles.navLink} ${active ? styles.active : ""}`}><Icon name={icon} /><span>{label}</span></a>)}</nav>
          <div className={styles.sidebarBottom}><button type="button" className={styles.logoutLink} onClick={() => setLogoutOpen(true)}><Icon name="logout" />Déconnexion</button></div>
        </aside>
        <div className={styles.workspace}>
          <main className={styles.main}>{children}</main>
        </div>
      </div>
      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} RoadmapAI. Espace réservé à l’administration.</span>
        <a href="#" onClick={(event) => event.preventDefault()}>Support &amp; Aide</a>
      </footer>
      <LogoutConfirmDialog open={logoutOpen} isLoading={logoutBusy} onConfirm={() => void logout()} onCancel={() => setLogoutOpen(false)} />
    </div>
  );
}
