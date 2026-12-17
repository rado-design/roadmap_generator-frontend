import { NavLink } from "react-router";
import { createPortal } from "react-dom";
import { useFeedbackEligibility, useFeedbackModalStore } from "../../../features/feedback";
import { FeedbackIcon, Icon } from "../Icon";
import styles from "./Sidebar.module.scss";

const navigation = [
  { to: "/dashboard", label: "Tableau de bord", icon: "dashboard", end: true },
  { to: "/roadmaps", label: "Roadmaps", icon: "map", end: false },
  { to: "/resources", label: "Ressources", icon: "menu_book", end: false },
  { to: "/settings", label: "Paramètres", icon: "settings", end: false },
];
const mobileLabels = ["Accueil", "Roadmaps", "Ressources", "Paramètres"];

export function Sidebar() {
  const { canShowFeedback } = useFeedbackEligibility();
  const openFeedbackModal = useFeedbackModalStore((state) => state.open);

  return (
    <>
      <aside className={styles.sidebar} aria-label="Navigation principale">
        <div className={styles.workspaceIdentity}>
          <span className={styles.workspaceIcon}>
            <Icon name="map" />
          </span>
          <span className={styles.workspaceCopy}>
            <strong>Mon espace</strong>
            <small>RoadmapAI</small>
          </span>
        </div>

        <nav className={styles.navigation} aria-label="Espace de travail">
          {navigation.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.active : ""}`.trim()
              }
            >
              <Icon name={icon} className={styles.navIcon} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.bottomNavigation}>
          {canShowFeedback ? (
            <button
              className={`${styles.navLink} ${styles.feedbackNavButton}`}
              type="button"
              onClick={openFeedbackModal}
            >
              <FeedbackIcon className={styles.navIcon} />
              <span>Donner mon avis</span>
            </button>
          ) : null}
          <button
            className={styles.navLink}
            type="button"
            disabled
            title="Le centre d’aide sera disponible prochainement."
          >
            <Icon name="help_outline" className={styles.navIcon} />
            <span>Centre d’aide</span>
          </button>
        </div>
      </aside>

      {createPortal(
        // Keep fixed positioning relative to the viewport, outside #root's mobile zoom context.
        <nav className={styles.mobileNavigation} aria-label="Navigation principale">
          {navigation.map(({ to, icon }, index) => (
            <NavLink
              key={to}
              to={to}
              end={index === 0}
              aria-label={mobileLabels[index]}
              className={({ isActive }) =>
                `${styles.mobileNavLink} ${isActive ? styles.mobileActive : ""}`.trim()
              }
            >
              <Icon name={icon} className={styles.navIcon} />
              <span>{mobileLabels[index]}</span>
            </NavLink>
          ))}
        </nav>,
        document.body,
      )}
    </>
  );
}
