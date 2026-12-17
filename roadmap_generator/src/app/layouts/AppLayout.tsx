import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { useAuthStore } from "../../shared/lib/authStore";
import { apiClient } from "../../shared/lib/axios";
import { queryClient } from "../../shared/lib/queryClient";
import { Footer } from "../../shared/components/Footer";
import { AppTopBar } from "../../shared/components/AppTopBar";
import { Sidebar } from "../../shared/components/Sidebar";
import { LogoutConfirmDialog } from "../../shared/components/LogoutConfirmDialog/LogoutConfirmDialog";
import { FeedbackSurveyDialog, useFeedbackModalStore } from "../../features/feedback";
import styles from "./AppLayout.module.scss";

interface AppLayoutProps {
  children: ReactNode;
  headerActions?: ReactNode;
  contentClassName?: string;
  mainClassName?: string;
  onSearch?: (query: string) => void;
}

/** Cadre commun des pages de l'application, distinct du shell public/auth. */
export function AppLayout({
  children,
  headerActions,
  contentClassName,
  mainClassName,
  onSearch,
}: AppLayoutProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string>();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const clearAccessToken = useAuthStore((state) => state.clearAccessToken);
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.classList.add("app-shell-active");
    document.body.classList.add("app-shell-active");
    return () => {
      document.documentElement.classList.remove("app-shell-active");
      document.body.classList.remove("app-shell-active");
    };
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setLogoutError(undefined);
    try {
      await apiClient.post("api/v1/auth/logout");
      useFeedbackModalStore.getState().close();
      queryClient.clear();
      clearAccessToken();
      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Déconnexion impossible. Vérifiez votre connexion puis réessayez.");
      setLogoutConfirmOpen(false);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className={styles.layout}>
      <AppTopBar
        actions={headerActions}
        onSearch={onSearch}
        onLogout={() => setLogoutConfirmOpen(true)}
        isLoggingOut={isLoggingOut}
        logoutError={logoutError}
      />

      <div className={styles.shell}>
        <Sidebar />

        <div className={styles.workspace}>
          <main className={`${styles.main} ${mainClassName ?? ""}`.trim()}>
            <div className={`${styles.content} ${contentClassName ?? ""}`.trim()}>
              {children}
            </div>
          </main>
          <div className={styles.mobileFooter}>
            <Footer />
          </div>
        </div>
      </div>

      <LogoutConfirmDialog
        open={logoutConfirmOpen}
        isLoading={isLoggingOut}
        onConfirm={() => void handleLogout()}
        onCancel={() => setLogoutConfirmOpen(false)}
      />

      <FeedbackSurveyDialog />

      <div className={styles.desktopFooter}>
        <Footer />
      </div>
    </div>
  );
}
