// Décide quand proposer le formulaire d'avis après "Terminer la partie" :
// dès la première partie terminée, puis à chaque fin de partie suivante tant
// que la personne n'a pas répondu, avec une relance au plus tous les 14 jours
// si elle a passé son tour. Plus jamais de relance une fois l'avis envoyé.
// Statut en localStorage (léger, pas besoin d'être parfaitement synchronisé
// entre appareils pour une simple relance d'avis).
const STATUS_KEY = "oons-review-status";
const SKIP_UNTIL_KEY = "oons-review-skip-until";
const SKIP_RETRY_DAYS = 14;

type ReviewStatus = "not_asked" | "skipped_once" | "done";

function readStatus(): ReviewStatus {
  if (typeof window === "undefined") return "not_asked";
  const raw = window.localStorage.getItem(STATUS_KEY);
  return raw === "skipped_once" || raw === "done" ? raw : "not_asked";
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // localStorage indisponible : la relance sera simplement moins précise, sans impact critique.
  }
}

// Renvoie s'il faut proposer le formulaire d'avis maintenant (à appeler une
// fois par clic sur "Terminer la partie").
export function recordGameCompletedAndShouldPromptReview(): boolean {
  const status = readStatus();
  if (status === "done") return false;
  if (status === "not_asked") return true;

  // Déjà passée au moins une fois : on ne relance qu'au bout du délai, mais
  // indéfiniment (jamais de "done" forcé tant qu'elle n'a pas répondu).
  const skipUntilRaw = window.localStorage.getItem(SKIP_UNTIL_KEY);
  const skipUntil = skipUntilRaw ? Number(skipUntilRaw) : 0;
  return Date.now() >= skipUntil;
}

export function recordReviewSkipped() {
  write(STATUS_KEY, "skipped_once");
  write(SKIP_UNTIL_KEY, String(Date.now() + SKIP_RETRY_DAYS * 24 * 60 * 60 * 1000));
}

export function recordReviewSubmitted() {
  write(STATUS_KEY, "done");
}
