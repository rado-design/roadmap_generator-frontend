import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "../features/users";
import { ActivityLoader } from "../shared/components/ActivityLoader/ActivityLoader";
import { useAuthStore } from "../shared/lib/authStore";
import styles from "./RouteGuards.module.scss";

interface RouteGuardProps {
  children: ReactNode;
}

/** Redirige les utilisateurs connectés hors des pages publiques d'entrée. */
export function PublicOnlyRoute({ children }: RouteGuardProps) {
  const status = useAuthStore((state) => state.status);

  if (status === "authenticated") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

/** Réserve les pages de l'espace de travail aux sessions restaurées/actives. */
export function RequireAuthRoute({ children }: RouteGuardProps) {
  const status = useAuthStore((state) => state.status);
  const location = useLocation();

  if (status !== "authenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

/** Charge le profil du compte pour valider le rôle avant de rendre une route d'administration. */
export function RequireAdminRoute({ children }: RouteGuardProps) {
  const status = useAuthStore((state) => state.status);
  const location = useLocation();
  const userQuery = useQuery({ queryKey: ["users", "me"], queryFn: getCurrentUser, enabled: status === "authenticated" });

  if (status !== "authenticated") return <Navigate to="/login" replace state={{ from: location }} />;
  if (userQuery.isLoading) return <main className={styles.adminGuard}><ActivityLoader title="Vérification des accès" /></main>;
  if (userQuery.isError) return <main className={styles.adminGuard}><div className={styles.adminError} role="alert"><p>Impossible de vérifier votre rôle. Réessayez dans un instant.</p><button type="button" onClick={() => void userQuery.refetch()}>Réessayer</button></div></main>;
  if (userQuery.data?.role !== "admin") return <Navigate to="/dashboard" replace />;
  return children;
}
