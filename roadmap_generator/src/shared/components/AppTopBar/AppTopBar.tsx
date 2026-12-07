import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "../../../features/users";
import { Icon } from "../Icon";
import styles from "./AppTopBar.module.scss";

interface AppTopBarProps {
  actions?: ReactNode;
  brandTo?: string;
  brandSuffix?: ReactNode;
  searchLabel?: string;
  searchPlaceholder?: string;
  variant?: "default" | "admin";
  onSearch?: (query: string) => void;
  onLogout: () => void;
  isLoggingOut: boolean;
  logoutError?: string;
}

export function AppTopBar({
  actions,
  brandTo = "/dashboard",
  brandSuffix,
  searchLabel = "Rechercher une roadmap",
  searchPlaceholder = "Rechercher une roadmap…",
  variant = "default",
  onSearch,
  onLogout,
  isLoggingOut,
  logoutError,
}: AppTopBarProps) {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("roadmapai-theme") === "dark";
    } catch {
      return false;
    }
  });
  const [query, setQuery] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const location = useLocation();
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const currentUserQuery = useQuery({ queryKey: ["users", "me"], queryFn: getCurrentUser });
  const currentUser = currentUserQuery.data;
  const displayName = [currentUser?.first_name, currentUser?.name].filter(Boolean).join(" ") || currentUser?.email || "Mon compte";
  const initials = [currentUser?.first_name?.charAt(0), currentUser?.name?.charAt(0)].filter(Boolean).join("").toLocaleUpperCase("fr") || "R";

  useEffect(() => {
    if (!profileMenuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) setProfileMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileMenuOpen]);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = isDarkMode ? "dark" : "light";
    try {
      window.localStorage.setItem("roadmapai-theme", isDarkMode ? "dark" : "light");
    } catch {
      // The theme remains usable for this session when storage is unavailable.
    }
  }, [isDarkMode]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedQuery = query.trim();
    if (normalizedQuery) onSearch?.(normalizedQuery);
  };

  return (
    <header className={`${styles.topBar} ${variant === "admin" ? styles.admin : ""}`}>
      <div className={styles.inner}>
        <div className={styles.brandArea}>
          <Link className={styles.brand} to={brandTo} aria-label="RoadmapAI, tableau de bord">RoadmapAI</Link>
          {brandSuffix}
        </div>

        <form className={styles.search} role="search" onSubmit={handleSubmit}>
          <label className={styles.visuallyHidden} htmlFor="app-search">
            {searchLabel}
          </label>
          <Icon name="search" className={styles.searchIcon} />
          <input
            id="app-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={searchPlaceholder}
            autoComplete="off"
          />
        </form>

        <div className={styles.actions}>
          {actions}
          <button
            className={styles.utilityButton}
            type="button"
            disabled
            aria-label="Notifications bientôt disponibles"
            title="Les notifications seront disponibles prochainement."
          >
            <Icon name="notifications" />
          </button>
          <button
            className={styles.utilityButton}
            type="button"
            aria-label={isDarkMode ? "Activer le mode clair" : "Activer le mode sombre"}
            title={isDarkMode ? "Activer le mode clair" : "Activer le mode sombre"}
            aria-pressed={isDarkMode}
            onClick={() => setIsDarkMode((dark) => !dark)}
          >
            <Icon name={isDarkMode ? "light_mode" : "dark_mode"} />
          </button>
          <div className={styles.profileMenuRoot} ref={profileMenuRef}>
            <button
              className={styles.profileTrigger}
              type="button"
              aria-label={`Menu du profil de ${displayName}`}
              aria-expanded={profileMenuOpen}
              aria-controls="profile-shortcuts"
              onClick={() => setProfileMenuOpen((open) => !open)}
            >
              {currentUser?.avatar_url ? (
                <img className={styles.avatarImage} src={currentUser.avatar_url} alt="" />
              ) : (
                <span className={styles.avatar} aria-hidden="true">{initials}</span>
              )}
            </button>
            {profileMenuOpen ? (
              <div className={styles.profileMenu} id="profile-shortcuts">
                <div className={styles.profileMenuIdentity}>
                  {currentUser?.avatar_url ? <img className={styles.menuAvatar} src={currentUser.avatar_url} alt="" /> : <span className={styles.menuAvatarFallback}>{initials}</span>}
                  <div><strong>{displayName}</strong><span>{currentUser?.email}</span></div>
                </div>
                <div className={styles.profileMenuLinks}>
                  {currentUser?.role === "admin" ? (
                    <Link to={location.pathname.startsWith("/admin") ? "/dashboard" : "/admin"} onClick={() => setProfileMenuOpen(false)}>
                      <Icon name={location.pathname.startsWith("/admin") ? "person" : "admin_panel_settings"} />
                      {location.pathname.startsWith("/admin") ? "Interface utilisateur" : "Espace admin"}
                    </Link>
                  ) : null}
                  <Link to="/settings" state={{ settingsSection: "general" }} onClick={() => setProfileMenuOpen(false)}><Icon name="manage_accounts" />Mon compte</Link>
                  <Link to="/settings" state={{ settingsSection: "security" }} onClick={() => setProfileMenuOpen(false)}><Icon name="lock" />Mot de passe</Link>
                  <Link to="/settings" state={{ settingsSection: "quota" }} onClick={() => setProfileMenuOpen(false)}><Icon name="credit_card" />Quotas d’utilisation</Link>
                  <Link to="/settings" state={{ settingsSection: "learner" }} onClick={() => setProfileMenuOpen(false)}><Icon name="school" />Profil d’apprenant</Link>
                </div>
                {logoutError ? <p className={styles.profileMenuError} role="alert">{logoutError}</p> : null}
                <button className={styles.profileLogout} type="button" disabled={isLoggingOut} onClick={() => { setProfileMenuOpen(false); onLogout(); }}>
                  <Icon name="logout" />{isLoggingOut ? "Déconnexion…" : "Se déconnecter"}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
