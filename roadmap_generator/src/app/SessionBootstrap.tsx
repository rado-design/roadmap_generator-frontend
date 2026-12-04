import { useEffect, useState, type ReactNode } from "react";
import { useAuthStore } from "../shared/lib/authStore";
import { refreshAccessToken } from "../shared/lib/axios";
import { RoadmapSplashLoader } from "../shared/components/RoadmapLoader/RoadmapLoader";
import { useRoadmapGenerationStore } from "../features/roadmaps/hooks/useRoadmapGenerationStore";

interface SessionBootstrapProps {
  children: ReactNode;
}

/**
 * Tente de restaurer la session au chargement de l'app via le cookie
 * HttpOnly refresh_token (voir shared/lib/axios.ts::refreshAccessToken).
 *
 * Le cookie n'est jamais lu en JS — on ne sait s'il existe/est valide qu'en
 * essayant l'appel. Un échec (absent, expiré) est silencieux : l'utilisateur
 * reste simplement déconnecté, ce n'est pas une erreur à afficher.
 *
 * Le rendu des routes est retardé jusqu'à résolution pour éviter un flash de
 * contenu "déconnecté" avant que la session ne soit restaurée.
 */
export function SessionBootstrap({ children }: SessionBootstrapProps) {
  const status = useAuthStore((state) => state.status);
  const [progress, setProgress] = useState(0);
  const [showLoader, setShowLoader] = useState(true);

  useEffect(() => {
    void refreshAccessToken();
  }, []);

  useEffect(() => {
    if (status !== "idle") {
      setProgress(100);
      const timeout = window.setTimeout(() => setShowLoader(false), 220);
      return () => window.clearTimeout(timeout);
    }

    const interval = window.setInterval(() => {
      setProgress((current) => current >= 92 ? current : Math.min(92, current + Math.max(1, Math.ceil((92 - current) * 0.08))));
    }, 260);
    return () => window.clearInterval(interval);
  }, [status]);

  useEffect(() => {
    if (status === "authenticated") {
      void useRoadmapGenerationStore.getState().resume();
    }
  }, [status]);

  if (status === "idle" || showLoader) {
    return <RoadmapSplashLoader progress={progress} />;
  }

  return children;
}
