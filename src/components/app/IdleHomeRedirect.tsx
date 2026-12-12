"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const LAST_HIDDEN_AT_KEY = "oons-last-hidden-at";
// "Un certain temps" demandé : au-delà, on considère la visite précédente
// terminée et on revient à l'accueil plutôt que de reprendre où on était.
const IDLE_THRESHOLD_MS = 15 * 60 * 1000;

// Monté une fois dans le layout de /app (voir src/app/app/layout.tsx) : ni le
// bouton "précédent" du téléphone, ni la reprise d'une appli installée après
// fermeture ne sont pilotables depuis le code (comportement du navigateur/OS).
// Mais on peut détecter "l'appli a été en arrière-plan plus de 15 minutes" via
// l'API Page Visibility, dans les deux cas (reprise à chaud ou redémarrage à
// froid, d'où localStorage plutôt que sessionStorage) et renvoyer vers la
// roue à ce moment-là, ce qui couvre le symptôme concret rapporté.
export function IdleHomeRedirect() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    function redirectIfIdleTooLong() {
      try {
        const lastHiddenAt = window.localStorage.getItem(LAST_HIDDEN_AT_KEY);
        if (lastHiddenAt && Date.now() - Number(lastHiddenAt) > IDLE_THRESHOLD_MS) {
          window.localStorage.removeItem(LAST_HIDDEN_AT_KEY);
          if (pathname !== "/app") router.replace("/app");
        }
      } catch {
        // Stockage indisponible : pas de redirection automatique, sans impact critique.
      }
    }

    // Couvre le redémarrage à froid (processus tué, relancé sur la même page).
    redirectIfIdleTooLong();

    function handleVisibilityChange() {
      try {
        if (document.visibilityState === "hidden") {
          window.localStorage.setItem(LAST_HIDDEN_AT_KEY, String(Date.now()));
        } else {
          redirectIfIdleTooLong();
        }
      } catch {
        // Stockage indisponible : sans impact critique.
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [pathname, router]);

  return null;
}
